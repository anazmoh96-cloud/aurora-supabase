import React, { useState, useEffect } from "react";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "../../firebase";
import { Save, Plus, Trash2 } from "lucide-react";
import toast from "react-hot-toast";

export default function PricingSettings() {
  const [plans, setPlans] = useState<any[]>([]);
  const [bankAccounts, setBankAccounts] = useState<any[]>([]);
  const [contacts, setContacts] = useState({ whatsapp: "", telegram: "" });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      setLoading(true);
      const plansDoc = await getDoc(doc(db, "settings", "subscriptionPlans"));
      if (plansDoc.exists()) setPlans(plansDoc.data().plans || []);

      const infoDoc = await getDoc(doc(db, "settings", "paymentInfo"));
      if (infoDoc.exists()) {
        const data = infoDoc.data();
        setBankAccounts(data.bankAccounts || []);
        setContacts({ whatsapp: data.whatsapp || "", telegram: data.telegram || "" });
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed to load settings");
    } finally {
      setLoading(false);
    }
  };

  const handleSavePlans = async () => {
    try {
      await setDoc(doc(db, "settings", "subscriptionPlans"), { plans });
      toast.success("Subscription plans saved");
    } catch (err) {
      console.error(err);
      toast.error("Failed to save plans");
    }
  };

  const handleSavePaymentInfo = async () => {
    try {
      await setDoc(doc(db, "settings", "paymentInfo"), {
        bankAccounts,
        whatsapp: contacts.whatsapp,
        telegram: contacts.telegram
      });
      toast.success("Payment settings saved");
    } catch (err) {
      console.error(err);
      toast.error("Failed to save payment settings");
    }
  };

  const updatePlan = (index: number, field: string, value: any) => {
    const newPlans = [...plans];
    newPlans[index][field] = value;
    setPlans(newPlans);
  };

  const addPlan = () => {
    setPlans([...plans, { name: "New Plan", durationDays: 30, priceSDG: 0, recommended: false }]);
  };

  const removePlan = (index: number) => {
    const newPlans = [...plans];
    newPlans.splice(index, 1);
    setPlans(newPlans);
  };

  const updateBank = (index: number, field: string, value: any) => {
    const newBanks = [...bankAccounts];
    newBanks[index][field] = value;
    setBankAccounts(newBanks);
  };

  const addBank = () => {
    setBankAccounts([...bankAccounts, { bankName: "Bank Name", accountNumber: "" }]);
  };

  const removeBank = (index: number) => {
    const newBanks = [...bankAccounts];
    newBanks.splice(index, 1);
    setBankAccounts(newBanks);
  };

  if (loading) {
    return <div className="p-8">Loading settings...</div>;
  }

  return (
    <div className="space-y-10 max-w-4xl">
      <div>
        <h1 className="text-2xl font-serif text-plum-900 tracking-tight">Pricing & Payment Settings</h1>
        <p className="text-slate-500">Configure subscription plans and payment methods displayed to users.</p>
      </div>

      {/* Subscription Plans */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-lg font-bold text-slate-900">Subscription Plans</h2>
          <div className="flex space-x-3">
            <button onClick={addPlan} className="flex items-center space-x-1 text-sm font-medium text-slate-600 hover:text-plum-800 transition-colors">
              <Plus className="w-4 h-4" />
              <span>Add Plan</span>
            </button>
            <button onClick={handleSavePlans} className="flex items-center space-x-2 bg-plum-800 text-white px-4 py-2 rounded-xl text-sm font-medium hover:bg-plum-900 transition-colors">
              <Save className="w-4 h-4" />
              <span>Save Plans</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                <th className="p-3 font-medium">Plan Name</th>
                <th className="p-3 font-medium">Duration (Days)</th>
                <th className="p-3 font-medium">Price (SDG)</th>
                <th className="p-3 font-medium text-center">Recommended</th>
                <th className="p-3 font-medium text-center w-12"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {plans.map((plan, idx) => (
                <tr key={idx} className="hover:bg-slate-50 transition-colors">
                  <td className="p-2 border-r border-slate-100">
                    <input type="text" value={plan.name} onChange={(e) => updatePlan(idx, "name", e.target.value)} className="w-full bg-transparent p-2 outline-none focus:bg-white focus:ring-2 focus:ring-plum-200 rounded" />
                  </td>
                  <td className="p-2 border-r border-slate-100">
                    <input type="number" value={plan.durationDays} onChange={(e) => updatePlan(idx, "durationDays", parseInt(e.target.value))} className="w-full bg-transparent p-2 outline-none focus:bg-white focus:ring-2 focus:ring-plum-200 rounded" />
                  </td>
                  <td className="p-2 border-r border-slate-100">
                    <input type="number" value={plan.priceSDG} onChange={(e) => updatePlan(idx, "priceSDG", parseInt(e.target.value))} className="w-full bg-transparent p-2 outline-none focus:bg-white focus:ring-2 focus:ring-plum-200 rounded" />
                  </td>
                  <td className="p-2 border-r border-slate-100 text-center">
                    <input type="checkbox" checked={plan.recommended || false} onChange={(e) => updatePlan(idx, "recommended", e.target.checked)} className="w-4 h-4 text-plum-600 rounded border-slate-300" />
                  </td>
                  <td className="p-2 text-center">
                    <button onClick={() => removePlan(idx)} className="p-1.5 text-slate-400 hover:text-red-600 rounded transition-colors"><Trash2 className="w-4 h-4" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {plans.length === 0 && <p className="text-center p-4 text-slate-500">No plans defined.</p>}
        </div>
      </div>

      {/* Payment Settings */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-lg font-bold text-slate-900">Payment Information</h2>
          <button onClick={handleSavePaymentInfo} className="flex items-center space-x-2 bg-plum-800 text-white px-4 py-2 rounded-xl text-sm font-medium hover:bg-plum-900 transition-colors">
            <Save className="w-4 h-4" />
            <span>Save Payment Info</span>
          </button>
        </div>

        <div className="space-y-8">
          <div>
            <div className="flex justify-between items-end mb-4">
              <h3 className="text-sm font-medium text-slate-700">Bank Accounts</h3>
              <button onClick={addBank} className="flex items-center space-x-1 text-sm font-medium text-slate-600 hover:text-plum-800 transition-colors">
                <Plus className="w-4 h-4" />
                <span>Add Bank</span>
              </button>
            </div>
            
            <div className="overflow-x-auto border rounded-xl">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                    <th className="p-3 font-medium">Bank Name</th>
                    <th className="p-3 font-medium">Account Number</th>
                    <th className="p-3 font-medium text-center w-12"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {bankAccounts.map((bank, idx) => (
                    <tr key={idx} className="hover:bg-slate-50 transition-colors">
                      <td className="p-2 border-r border-slate-100">
                        <input type="text" value={bank.bankName} onChange={(e) => updateBank(idx, "bankName", e.target.value)} className="w-full bg-transparent p-2 outline-none focus:bg-white focus:ring-2 focus:ring-plum-200 rounded" />
                      </td>
                      <td className="p-2 border-r border-slate-100">
                        <input type="text" value={bank.accountNumber} onChange={(e) => updateBank(idx, "accountNumber", e.target.value)} className="w-full bg-transparent p-2 outline-none focus:bg-white focus:ring-2 focus:ring-plum-200 rounded font-mono" />
                      </td>
                      <td className="p-2 text-center">
                        <button onClick={() => removeBank(idx)} className="p-1.5 text-slate-400 hover:text-red-600 rounded transition-colors"><Trash2 className="w-4 h-4" /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {bankAccounts.length === 0 && <p className="text-center p-4 text-slate-500 border-t">No bank accounts defined.</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">WhatsApp Number (with country code)</label>
              <input 
                type="text" 
                value={contacts.whatsapp}
                onChange={(e) => setContacts({...contacts, whatsapp: e.target.value})}
                placeholder="+249904484606"
                className="w-full p-2.5 border border-slate-200 rounded-lg outline-none focus:border-plum-400 font-mono"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Telegram Number / Username</label>
              <input 
                type="text" 
                value={contacts.telegram}
                onChange={(e) => setContacts({...contacts, telegram: e.target.value})}
                placeholder="+249904484606"
                className="w-full p-2.5 border border-slate-200 rounded-lg outline-none focus:border-plum-400 font-mono"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
