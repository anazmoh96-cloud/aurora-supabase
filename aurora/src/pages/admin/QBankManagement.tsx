import React, { useState, useEffect } from "react";
import { collection, getDocs, doc, setDoc, deleteDoc, writeBatch, query, where } from "firebase/firestore";
import { db } from "../../firebase";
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

  // Single Form State
  const [currentId, setCurrentId] = useState<string>("");
  const [formData, setFormData] = useState({
    category: "obstetrics",
    topic: "",
    stem: "",
    options: ["", "", "", ""],
    correctAnswer: "A",
    explanation: ""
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
        setQuestions([]);
        setHasUnsavedChanges(false);
        setDeletedIds(new Set());
        setLoading(false);
        return;
      }

      let qRef = collection(db, "questions");
      let q = query(qRef, 
        where("qbankCategory", "==", filterCategory.toLowerCase()),
        where("topicSlug", "==", formatTopicSlug(filterTopic))
      );

      const snap = await getDocs(q);
      const loaded = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setQuestions(loaded);
      setHasUnsavedChanges(false);
      setDeletedIds(new Set());
    } catch (err) {
      console.error(err);
      toast.error("Failed to load questions");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQuestions();
  }, [filterCategory, filterTopic]);

  const handleLocalEdit = (id: string, field: string, value: any, optionsIndex?: number) => {
    setQuestions(prev => prev.map(q => {
      if (q.id !== id) return q;
      let updated = { ...q };
      if (optionsIndex !== undefined) {
        const newOptions = [...(updated.options || ["", "", "", ""])];
        newOptions[optionsIndex] = value;
        updated.options = newOptions;
      } else {
        updated[field] = value;
        if (field === 'qbankCategory') {
          updated.topicSlug = ""; // Reset topic when category changes
        }
      }
      return updated;
    }));
    setHasUnsavedChanges(true);
  };

  const handleAddEmptyRow = () => {
    const newDocRef = doc(collection(db, "questions"));
    const newQ = {
      id: newDocRef.id,
      qbankCategory: filterCategory !== "All Categories" ? filterCategory.toLowerCase() : "obstetrics",
      topicSlug: filterTopic !== "All Topics" && filterTopic ? formatTopicSlug(filterTopic) : "",
      text: "New Question",
      options: ["Option A", "Option B", "Option C", "Option D"],
      correctAnswer: "A",
      explanation: "",
      isNew: true
    };
    setQuestions([newQ, ...questions]);
    setHasUnsavedChanges(true);
  };

  const handleDeleteRowLocal = (id: string) => {
    const q = questions.find(item => item.id === id);
    if (q && !q.isNew) {
      setDeletedIds(prev => new Set(prev).add(id));
    }
    setQuestions(questions.filter(item => item.id !== id));
    setHasUnsavedChanges(true);
  };

  const handleSaveAll = async () => {
    if (!hasUnsavedChanges) return;
    
    try {
      const batch = writeBatch(db);
      
      // Handle Deletes
      deletedIds.forEach(id => {
        batch.delete(doc(db, "questions", id));
      });
      
      // Handle Updates & Creates
      questions.forEach(q => {
        const qRef = doc(db, "questions", q.id);
        const qData = {
          qbankCategory: q.qbankCategory || "obstetrics",
          topicSlug: q.topicSlug || "",
          text: q.text || "",
          options: q.options || ["", "", "", ""],
          correctAnswer: q.correctAnswer || "A", // "A", "B", "C", "D"
          explanation: q.explanation || ""
        };
        batch.set(qRef, qData, { merge: true });
      });

      await batch.commit();
      
      // Update local state to remove 'isNew' flags
      setQuestions(prev => prev.map(q => ({ ...q, isNew: false })));
      setDeletedIds(new Set());
      setHasUnsavedChanges(false);
      
      toast.success("Changes saved");
    } catch (err) {
      console.error(err);
      toast.error("Failed to save changes");
    }
  };

  const handleExportCSV = () => {
    const csvData = questions.map(q => ({
      ID: q.id,
      Category: q.qbankCategory,
      Topic: q.topicSlug,
      Stem: q.text,
      "Option A": q.options?.[0] || "",
      "Option B": q.options?.[1] || "",
      "Option C": q.options?.[2] || "",
      "Option D": q.options?.[3] || "",
      "Correct Answer (A-D)": q.correctAnswer || "A",
      Explanation: q.explanation || ""
    }));

    const csv = Papa.unparse(csvData);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", "qbank_export.csv");
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const executeImport = async () => {
    if (!importFile || !importCategory || !importTopic) return;
    setImporting(true);

    Papa.parse(importFile, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        try {
          let validCount = 0;
          let skippedCount = 0;
          const batch = writeBatch(db);

          for (const row of results.data as any[]) {
            if (!row.Stem || !row["Option A"] || !row["Option B"] || !row["Option C"] || !row["Option D"] || !row["Correct Answer"]) {
              skippedCount++;
              continue;
            }

            let correctAnswer = row["Correct Answer"];
            if (["0", "1", "2", "3"].includes(String(correctAnswer))) {
              correctAnswer = ["A", "B", "C", "D"][parseInt(correctAnswer)];
            }

            const docId = doc(collection(db, "questions")).id;
            
            batch.set(doc(db, "questions", docId), {
              qbankCategory: importCategory.toLowerCase(),
              topicSlug: formatTopicSlug(importTopic),
              text: row.Stem,
              options: [
                row["Option A"] || "",
                row["Option B"] || "",
                row["Option C"] || "",
                row["Option D"] || ""
              ],
              correctAnswer: correctAnswer,
              explanation: row.Explanation || ""
            });
            
            validCount++;
          }
          
          if (validCount > 0) {
            await batch.commit();
            await loadQuestions(); // refresh list
            toast.success(`${validCount} questions imported to ${importTopic}`);
          }
          
          if (skippedCount > 0) {
            toast.error(`${skippedCount} rows skipped due to missing fields`);
          }

          setIsImportModalOpen(false);
          setImportStep(1);
          setImportFile(null);
          setImportTopic("");
        } catch (error) {
          console.error("Error importing questions:", error);
          toast.error("Failed to import questions");
        } finally {
          setImporting(false);
        }
      }
    });
  };

  const loadIntoForm = (q: any) => {
    setCurrentId(q.id);
    let correctAnswer = q.correctAnswer || "A";
    if (typeof q.correctOptionIndex === "number") {
      correctAnswer = ["A", "B", "C", "D"][q.correctOptionIndex] || "A";
    }

    setFormData({
      category: q.qbankCategory || "obstetrics",
      topic: q.topicSlug || "",
      stem: q.text || "",
      options: q.options || ["", "", "", ""],
      correctAnswer: correctAnswer,
      explanation: q.explanation || ""
    });
    setActiveTab("single");
  };

  const saveSingleForm = async () => {
    try {
      const qRef = currentId ? doc(db, "questions", currentId) : doc(collection(db, "questions"));
      const newQ = {
        qbankCategory: formData.category,
        topicSlug: formData.topic,
        text: formData.stem,
        options: formData.options,
        correctAnswer: formData.correctAnswer,
        explanation: formData.explanation
      };
      await setDoc(qRef, newQ, { merge: true });
      toast.success("Question saved");
      if (!currentId) setCurrentId(qRef.id);
      loadQuestions();
    } catch (err) {
      console.error(err);
      toast.error("Failed to save question");
    }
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
          <button
            onClick={() => setActiveTab("table")}
            className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${activeTab === 'table' ? 'bg-white shadow-sm text-plum-900' : 'text-slate-600 hover:text-slate-900'}`}
          >
            Table View
          </button>
          <button
            onClick={() => { setActiveTab("single"); setCurrentId(""); setFormData({category:"obstetrics", topic:"", stem:"", options:["","","",""], correctAnswer:"A", explanation:""}); }}
            className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${activeTab === 'single' ? 'bg-white shadow-sm text-plum-900' : 'text-slate-600 hover:text-slate-900'}`}
          >
            Single View
          </button>
        </div>
      </div>

      {activeTab === "table" && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col flex-1 min-h-[500px]">
          <div className="p-4 border-b border-slate-200 flex justify-between items-center bg-slate-50 shrink-0">
            <div className="flex space-x-2">
              <button onClick={handleAddEmptyRow} className="flex items-center space-x-1 px-3 py-1.5 bg-plum-100 text-plum-800 rounded-lg text-sm font-medium hover:bg-plum-200 transition-colors">
                <Plus className="w-4 h-4" />
                <span>Add Row</span>
              </button>
            </div>
            <div className="flex space-x-2 items-center">
              <button 
                onClick={() => setIsImportModalOpen(true)}
                className="flex items-center space-x-1 px-3 py-1.5 bg-white border border-slate-200 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-50 transition-colors"
              >
                <Upload className="w-4 h-4" />
                <span>Import CSV</span>
              </button>
              <button onClick={handleExportCSV} className="flex items-center space-x-1 px-3 py-1.5 bg-white border border-slate-200 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-50 transition-colors">
                <Download className="w-4 h-4" />
                <span>Export CSV</span>
              </button>
              
              <div className="w-px h-6 bg-slate-200 mx-2"></div>
              
              {hasUnsavedChanges && (
                <span className="flex items-center space-x-1 text-xs font-bold text-amber-600 uppercase tracking-wider mr-2">
                  <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                  <span>Unsaved changes</span>
                </span>
              )}
              <button 
                onClick={handleSaveAll}
                disabled={!hasUnsavedChanges}
                className={`flex items-center space-x-1 px-4 py-1.5 rounded-lg text-sm font-bold transition-colors ${hasUnsavedChanges ? 'bg-[#883B65] text-white hover:bg-plum-900 shadow-sm' : 'bg-slate-100 text-slate-400 cursor-not-allowed'}`}
              >
                <Save className="w-4 h-4" />
                <span>Save All Changes</span>
              </button>
            </div>
          </div>
          
          {/* Filter Bar */}
          <div className="flex flex-col sm:flex-row gap-4 bg-white p-4 border-b border-slate-200 shrink-0">
            <div className="flex-1">
              <label className="block text-xs font-medium text-slate-500 mb-1">Category</label>
              <select
                className="w-full p-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-plum-400 focus:ring-1 focus:ring-plum-400"
                value={filterCategory}
                onChange={(e) => {
                  setFilterCategory(e.target.value);
                  setFilterTopic("All Topics");
                }}
              >
                <option value="All Categories">All Categories</option>
                <option value="Obstetrics">Obstetrics</option>
                <option value="Gynaecology">Gynaecology</option>
                <option value="Basics">Basics</option>
              </select>
            </div>
            <div className="flex-1">
              <label className="block text-xs font-medium text-slate-500 mb-1">Topic</label>
              <select
                className="w-full p-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-plum-400 focus:ring-1 focus:ring-plum-400 disabled:opacity-50"
                value={filterTopic}
                onChange={(e) => setFilterTopic(e.target.value)}
                disabled={filterCategory === "All Categories"}
              >
                <option value="All Topics">All Topics</option>
                {filterCategory !== "All Categories" && STUDY_TOPICS[filterCategory as keyof typeof STUDY_TOPICS]?.map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            {filterCategory !== "All Categories" && (
              <div className="flex items-end pb-1">
                <span className="text-sm font-medium text-slate-600 bg-slate-50 px-3 py-2 rounded-lg border border-slate-100">
                  Showing {questions.length} questions
                </span>
              </div>
            )}
          </div>

          <div className="overflow-x-auto flex-1">
            {loading ? (
              <div className="p-8 text-center text-slate-500">Loading questions...</div>
            ) : questions.length === 0 && filterCategory === "All Categories" ? (
              <div className="p-16 flex flex-col items-center justify-center text-slate-500">
                <Search className="w-12 h-12 text-slate-300 mb-4" />
                <p className="text-lg font-medium text-slate-700">Select a category and topic to view questions</p>
                <p className="text-sm mt-1">Questions will load based on your selection.</p>
              </div>
            ) : questions.length === 0 ? (
              <div className="p-16 flex flex-col items-center justify-center text-slate-500">
                <AlertCircle className="w-12 h-12 text-amber-300 mb-4" />
                <p className="text-lg font-medium text-slate-700">No questions found</p>
                <p className="text-sm mt-1">Try selecting a different topic or category.</p>
              </div>
            ) : (
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-plum-900 text-white border-b border-slate-200">
                    <th className="p-3 font-medium whitespace-nowrap min-w-[120px] sticky left-0 z-10 bg-plum-900">Category</th>
                    <th className="p-3 font-medium min-w-[150px]">Topic</th>
                    <th className="p-3 font-medium min-w-[300px]">Stem</th>
                    <th className="p-3 font-medium min-w-[150px]">Option A</th>
                    <th className="p-3 font-medium min-w-[150px]">Option B</th>
                    <th className="p-3 font-medium min-w-[150px]">Option C</th>
                    <th className="p-3 font-medium min-w-[150px]">Option D</th>
                    <th className="p-3 font-medium whitespace-nowrap">Correct (A-D)</th>
                    <th className="p-3 font-medium min-w-[200px]">Explanation</th>
                    <th className="p-3 font-medium w-16 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {questions.map((q, idx) => {
                    const rowTopics = STUDY_TOPICS[q.qbankCategory.charAt(0).toUpperCase() + q.qbankCategory.slice(1) as keyof typeof STUDY_TOPICS] || [];
                    return (
                      <tr key={q.id} className="hover:bg-slate-50 transition-colors">
                        <td className="p-2 border-r border-slate-100 sticky left-0 z-10 bg-white group-hover:bg-slate-50 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]">
                          <select 
                            className="w-full bg-transparent outline-none" 
                            value={q.qbankCategory} 
                            onChange={(e) => handleLocalEdit(q.id, 'qbankCategory', e.target.value)}
                          >
                            <option value="obstetrics">Obstetrics</option>
                            <option value="gynaecology">Gynaecology</option>
                            <option value="basics">Basics</option>
                          </select>
                        </td>
                        <td className="p-2 border-r border-slate-100">
                          <select 
                            className="w-full bg-transparent outline-none" 
                            value={q.topicSlug} 
                            onChange={(e) => handleLocalEdit(q.id, 'topicSlug', e.target.value)}
                          >
                            <option value="">Select Topic</option>
                            {rowTopics.map((t: string) => <option key={t} value={formatTopicSlug(t)}>{t}</option>)}
                          </select>
                        </td>
                        <td className="p-0 border-r border-slate-100">
                          <textarea 
                            className="w-full h-full min-h-[60px] p-2 bg-transparent outline-none resize-none" 
                            value={q.text} 
                            onChange={(e) => handleLocalEdit(q.id, 'text', e.target.value)} 
                          />
                        </td>
                        <td className="p-0 border-r border-slate-100"><textarea className="w-full h-full min-h-[60px] p-2 bg-transparent outline-none resize-none" value={q.options?.[0]} onChange={(e) => handleLocalEdit(q.id, 'options', e.target.value, 0)} /></td>
                        <td className="p-0 border-r border-slate-100"><textarea className="w-full h-full min-h-[60px] p-2 bg-transparent outline-none resize-none" value={q.options?.[1]} onChange={(e) => handleLocalEdit(q.id, 'options', e.target.value, 1)} /></td>
                        <td className="p-0 border-r border-slate-100"><textarea className="w-full h-full min-h-[60px] p-2 bg-transparent outline-none resize-none" value={q.options?.[2]} onChange={(e) => handleLocalEdit(q.id, 'options', e.target.value, 2)} /></td>
                        <td className="p-0 border-r border-slate-100"><textarea className="w-full h-full min-h-[60px] p-2 bg-transparent outline-none resize-none" value={q.options?.[3]} onChange={(e) => handleLocalEdit(q.id, 'options', e.target.value, 3)} /></td>
                        <td className="p-2 border-r border-slate-100 text-center">
                          <select 
                            className="w-full bg-transparent outline-none text-center font-bold" 
                            value={q.correctAnswer || (q.correctOptionIndex !== undefined ? ["A","B","C","D"][q.correctOptionIndex] : "A")}
                            onChange={(e) => handleLocalEdit(q.id, 'correctAnswer', e.target.value)}
                          >
                            <option value="A">A</option>
                            <option value="B">B</option>
                            <option value="C">C</option>
                            <option value="D">D</option>
                          </select>
                        </td>
                        <td className="p-0 border-r border-slate-100"><textarea className="w-full h-full min-h-[60px] p-2 bg-transparent outline-none resize-none" value={q.explanation} onChange={(e) => handleLocalEdit(q.id, 'explanation', e.target.value)} /></td>
                        <td className="p-2 text-center">
                          <button onClick={() => handleDeleteRowLocal(q.id)} className="p-1.5 text-slate-400 hover:text-red-600 rounded transition-colors"><Trash2 className="w-4 h-4" /></button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {activeTab === "single" && (
        <div className="flex gap-6 h-full">
          {/* Question List Sidebar */}
          <div className="w-64 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col shrink-0">
            <div className="p-4 border-b border-slate-100 bg-slate-50">
              <h3 className="font-bold text-slate-900 text-sm">Select Question</h3>
            </div>
            <div className="overflow-y-auto flex-1 p-2 space-y-1">
              <button 
                onClick={() => { setCurrentId(""); setFormData({category:"obstetrics", topic:"", stem:"", options:["","","",""], correctAnswer:"A", explanation:""}); }}
                className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium transition-colors ${!currentId ? 'bg-plum-100 text-plum-900' : 'text-slate-600 hover:bg-slate-100'}`}
              >
                + New Question
              </button>
              {questions.map((q, idx) => (
                <button 
                  key={q.id}
                  onClick={() => loadIntoForm(q)}
                  className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors truncate ${currentId === q.id ? 'bg-plum-100 text-plum-900 font-medium' : 'text-slate-600 hover:bg-slate-100'}`}
                >
                  {q.text || `Question ${idx + 1}`}
                </button>
              ))}
            </div>
          </div>

          {/* Form */}
          <div className="flex-1 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-serif text-plum-900">{currentId ? 'Edit Question' : 'Create New Question'}</h2>
              <button 
                onClick={saveSingleForm}
                className="flex items-center space-x-2 bg-[#883B65] text-white px-4 py-2 rounded-xl text-sm font-medium hover:bg-plum-900 transition-colors shadow-sm"
              >
                <Save className="w-4 h-4" />
                <span>Save Question</span>
              </button>
            </div>

            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Category</label>
                  <select 
                    value={formData.category}
                    onChange={(e) => setFormData({...formData, category: e.target.value, topic: ""})}
                    className="w-full p-2.5 border border-slate-200 rounded-lg outline-none focus:border-plum-400"
                  >
                    <option value="obstetrics">Obstetrics</option>
                    <option value="gynaecology">Gynaecology</option>
                    <option value="basics">Basics</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Topic</label>
                  <select 
                    value={formData.topic}
                    onChange={(e) => setFormData({...formData, topic: e.target.value})}
                    className="w-full p-2.5 border border-slate-200 rounded-lg outline-none focus:border-plum-400"
                  >
                    <option value="">Select Topic</option>
                    {topicsForCategory.map((t: string) => <option key={t} value={formatTopicSlug(t)}>{t}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Stem</label>
                <textarea 
                  value={formData.stem}
                  onChange={(e) => setFormData({...formData, stem: e.target.value})}
                  className="w-full p-3 border border-slate-200 rounded-lg outline-none focus:border-plum-400 min-h-[100px]"
                />
              </div>

              <div className="space-y-3">
                <label className="block text-sm font-medium text-slate-700">Options</label>
                {[0, 1, 2, 3].map((idx) => {
                  const letter = String.fromCharCode(65 + idx);
                  return (
                    <div key={idx} className="flex items-center space-x-3">
                      <div className="flex items-center justify-center w-8 h-8 rounded-full bg-slate-100 text-slate-500 font-bold text-sm shrink-0">
                        {letter}
                      </div>
                      <input 
                        type="text" 
                        value={formData.options[idx]}
                        onChange={(e) => {
                          const newOpt = [...formData.options];
                          newOpt[idx] = e.target.value;
                          setFormData({...formData, options: newOpt});
                        }}
                        className="flex-1 p-2 border border-slate-200 rounded-lg outline-none focus:border-plum-400"
                      />
                      <label className="flex items-center space-x-2 cursor-pointer">
                        <input 
                          type="radio" 
                          name="correctAnswer" 
                          checked={formData.correctAnswer === letter}
                          onChange={() => setFormData({...formData, correctAnswer: letter})}
                          className="w-4 h-4 text-plum-600 focus:ring-plum-500"
                        />
                        <span className="text-sm text-slate-600">Correct</span>
                      </label>
                    </div>
                  );
                })}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Explanation</label>
                <textarea 
                  value={formData.explanation}
                  onChange={(e) => setFormData({...formData, explanation: e.target.value})}
                  className="w-full p-3 border border-slate-200 rounded-lg outline-none focus:border-plum-400 min-h-[100px]"
                />
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Import Modal */}
      {isImportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900 bg-opacity-50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-xl">
            <div className="p-6 border-b border-slate-100 bg-plum-900 text-white flex justify-between items-center">
              <div>
                <h3 className="text-xl font-serif">Import CSV</h3>
                <p className="text-sm opacity-80 mt-1">Step {importStep} of 2</p>
              </div>
            </div>

            <div className="p-6">
              {importStep === 1 ? (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Category</label>
                    <select
                      className="w-full p-2.5 border border-slate-200 rounded-lg focus:outline-none focus:border-plum-400 focus:ring-1 focus:ring-plum-400"
                      value={importCategory}
                      onChange={(e) => {
                        setImportCategory(e.target.value);
                        setImportTopic("");
                      }}
                    >
                      <option value="Obstetrics">Obstetrics</option>
                      <option value="Gynaecology">Gynaecology</option>
                      <option value="Basics">Basics</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Topic</label>
                    <select
                      className="w-full p-2.5 border border-slate-200 rounded-lg focus:outline-none focus:border-plum-400 focus:ring-1 focus:ring-plum-400"
                      value={importTopic}
                      onChange={(e) => setImportTopic(e.target.value)}
                    >
                      <option value="">Select Topic</option>
                      {STUDY_TOPICS[importCategory as keyof typeof STUDY_TOPICS]?.map(t => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-2 mb-4">
                    <span className="px-2.5 py-1 bg-plum-100 text-plum-800 text-xs font-medium rounded-full">{importCategory}</span>
                    <span className="px-2.5 py-1 bg-plum-100 text-plum-800 text-xs font-medium rounded-full">{importTopic}</span>
                  </div>
                  
                  <div className="border-2 border-dashed border-slate-200 rounded-xl p-6 text-center hover:border-plum-400 transition-colors bg-slate-50">
                    <input 
                      type="file" 
                      id="csv-upload" 
                      accept=".csv" 
                      className="hidden" 
                      onChange={(e) => setImportFile(e.target.files?.[0] || null)}
                    />
                    <label htmlFor="csv-upload" className="cursor-pointer flex flex-col items-center">
                      <Upload className="w-8 h-8 text-plum-700 mb-3" />
                      <span className="text-sm font-medium text-slate-700">
                        {importFile ? importFile.name : "Click to select CSV file"}
                      </span>
                      {!importFile && <span className="text-xs text-slate-500 mt-1">Must be a .csv file</span>}
                    </label>
                  </div>

                  <div className="bg-amber-50 rounded-lg p-4 border border-amber-100 mt-4">
                    <p className="text-xs font-semibold text-amber-800 mb-2 flex items-center">
                      <AlertCircle className="w-3 h-3 mr-1" />
                      Expected Columns (Exact Match)
                    </p>
                    <p className="text-[10px] text-amber-700 font-mono leading-relaxed bg-white p-2 rounded border border-amber-200 overflow-x-auto whitespace-nowrap">
                      Stem, Option A, Option B, Option C, Option D, Correct Answer, Explanation
                    </p>
                  </div>
                </div>
              )}
            </div>
            
            <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end space-x-3">
              {importStep === 1 ? (
                <>
                  <button
                    onClick={() => {
                      setIsImportModalOpen(false);
                      setImportCategory("Obstetrics");
                      setImportTopic("");
                    }}
                    className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-200 rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => setImportStep(2)}
                    disabled={!importCategory || !importTopic}
                    className="px-6 py-2 bg-plum-800 hover:bg-plum-900 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Next
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => setImportStep(1)}
                    disabled={importing}
                    className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-200 rounded-lg transition-colors"
                  >
                    Back
                  </button>
                  <button
                    onClick={executeImport}
                    disabled={!importFile || importing}
                    className="px-6 py-2 bg-plum-800 hover:bg-plum-900 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
                  >
                    {importing ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        <span>Importing...</span>
                      </>
                    ) : (
                      <>
                        <Upload className="w-4 h-4" />
                        <span>Import</span>
                      </>
                    )}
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
