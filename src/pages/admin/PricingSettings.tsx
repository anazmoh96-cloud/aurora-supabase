import React, { useState, useEffect } from "react";
import { supabase } from "../../supabase";
import { Save, Plus, Trash2 } from "lucide-react";
import toast from "react-hot-toast";

export default function PricingSettings() {
  const [plans, setPlans] = useState<any[]>([]);
  const [bankAccounts, setBankAccounts] = useState<any[]>([]);
  const [contacts, setContacts] = useState({ whatsapp: "", telegram: "" });
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadSettings(); }, []);

  const loadSettings = async () => {
    try {
      setLoading(true);
      const { data: plansRow } = await supabase.from("settings").select("value").eq("key", "subscriptionPlans").single();
      if (plansRow) setPlans(plansRow.value?.plans || []);

      const { data: infoRow } = await supabase.from("settings").select("value").eq("key", "paymentInfo").single();
      if (infoRow) {
        setBankAccounts(infoRow.value?.bankAccounts || []);
        setContacts({ whatsapp: infoRow.value?.whatsapp || "", telegram: infoRow.value?.telegram || "" });
      }
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const handleSavePlans = async () => {
    try {
      await supabase.from("settings").upsert({ key: "subscriptionPlans", value: { plans } }, { onConflict: "key" });
      toast.success("Subscription plans saved");
    } catch (err) { toast.error("Failed to save plans"); }
  };

  const handleSavePaymentInfo = async () => {
    try {
      await supabase.from("settings").upsert({ key: "paymentInfo", value: { bankAccounts, ...contacts } }, { onConflict: "key" });
      toast.success("Payment settings saved");
    } catch (err) { toast.error("Failed to save payment settings"); }
  };

  const addPlan = () => setPlans([...plans, { name: "", price: "", duration: 30, description: "" }]);
  const removePlan = (i: number) => setPlans(plans.filter((_, idx) => idx !== i));
  const updatePlan = (i: number, field: string, value: any) => setPlans(plans.map((p, idx) => idx === i ? { ...p, [field]: value } : p));

  const addBank = () => setBankAccounts([...bankAccounts, { bankName: "", accountName: "", accountNumber: "" }]);
  const removeBank = (i: number) => setBankAccounts(bankAccounts.filter((_, idx) => idx !== i));
  const updateBank = (i: number, field: string, value: string) => setBankAccounts(bankAccounts.map((b, idx) => idx === i ? { ...b, [field]: value } : b));

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-plum-800"></div></div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-800">Pricing & Payment Settings</h1>

      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-slate-800">Subscription Plans</h2>
          <button onClick={addPlan} className="flex items-center space-x-1 text-sm text-plum-800 hover:text-plum-900">
            <Plus className="w-4 h-4" /><span>Add Plan</span>
          </button>
        </div>
        <div className="space-y-4">
          {plans.map((plan, i) => (
            <div key={i} className="grid grid-cols-2 md:grid-cols-4 gap-3 p-4 bg-slate-50 rounded-xl">
              {["name", "price", "duration", "description"].map((field) => (
                <div key={field}>
                  <label className="text-xs text-slate-500 capitalize">{field}</label>
                  <input className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-200 text-sm" value={plan[field] || ""} onChange={(e) => updatePlan(i, field, e.target.value)} />
                </div>
              ))}
              <button onClick={() => removePlan(i)} className="self-end p-2 text-red-500 hover:bg-red-50 rounded-lg"><Trash2 className="w-4 h-4" /></button>
            </div>
          ))}
        </div>
        <button onClick={handleSavePlans} className="mt-4 flex items-center space-x-2 px-4 py-2 bg-plum-800 text-white rounded-xl text-sm hover:bg-plum-900">
          <Save className="w-4 h-4" /><span>Save Plans</span>
        </button>
      </div>

      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-slate-800">Bank Accounts</h2>
          <button onClick={addBank} className="flex items-center space-x-1 text-sm text-plum-800 hover:text-plum-900">
            <Plus className="w-4 h-4" /><span>Add Account</span>
          </button>
        </div>
        <div className="space-y-4">
          {bankAccounts.map((bank, i) => (
            <div key={i} className="grid grid-cols-1 md:grid-cols-3 gap-3 p-4 bg-slate-50 rounded-xl">
              {["bankName", "accountName", "accountNumber"].map((field) => (
                <div key={field}>
                  <label className="text-xs text-slate-500">{field.replace(/([A-Z])/g, " $1").trim()}</label>
                  <input className="w-full mt-1 px-3 py-2 rounded-lg border border-slate-200 text-sm" value={bank[field] || ""} onChange={(e) => updateBank(i, field, e.target.value)} />
                </div>
              ))}
              <button onClick={() => removeBank(i)} className="self-end p-2 text-red-500 hover:bg-red-50 rounded-lg"><Trash2 className="w-4 h-4" /></button>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-4 mt-4">
          {["whatsapp", "telegram"].map((field) => (
            <div key={field}>
              <label className="text-sm text-slate-600 capitalize">{field}</label>
              <input className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 text-sm" value={(contacts as any)[field]} onChange={(e) => setContacts((p) => ({ ...p, [field]: e.target.value }))} />
            </div>
          ))}
        </div>
        <button onClick={handleSavePaymentInfo} className="mt-4 flex items-center space-x-2 px-4 py-2 bg-plum-800 text-white rounded-xl text-sm hover:bg-plum-900">
          <Save className="w-4 h-4" /><span>Save Payment Info</span>
        </button>
      </div>
    </div>
  );
}
