import React, { useRef, useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import { CheckCircle2, XCircle, Copy, Check, MessageCircle, Send, Star } from "lucide-react";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../firebase";

export default function Subscription() {
  const { profile } = useAuth();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  
  const [plans, setPlans] = useState<any[]>([]);
  const [bankAccounts, setBankAccounts] = useState<any[]>([]);
  const [contacts, setContacts] = useState({ whatsapp: "+249904484606", telegram: "+249904484606" });
  const [loadingSettings, setLoadingSettings] = useState(true);

  const paymentSectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const plansDoc = await getDoc(doc(db, "settings", "subscriptionPlans"));
        if (plansDoc.exists()) setPlans(plansDoc.data().plans || []);

        const infoDoc = await getDoc(doc(db, "settings", "paymentInfo"));
        if (infoDoc.exists()) {
          const data = infoDoc.data();
          setBankAccounts(data.bankAccounts || []);
          if (data.whatsapp) setContacts(prev => ({ ...prev, whatsapp: data.whatsapp }));
          if (data.telegram) setContacts(prev => ({ ...prev, telegram: data.telegram }));
        }
      } catch (err) {
        console.error("Failed to fetch subscription settings:", err);
      } finally {
        setLoadingSettings(false);
      }
    };
    fetchSettings();
  }, []);

  const isActive = profile?.subscriptionStatus === "active";
  
  const expiryDate = profile?.subscription_expires_at 
    ? (profile.subscription_expires_at.toDate ? profile.subscription_expires_at.toDate() : new Date(profile.subscription_expires_at)) 
    : null;
    
  const formattedExpiry = expiryDate 
    ? new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric' }).format(expiryDate)
    : "Unknown Date";

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const scrollToPayment = () => {
    paymentSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
    
    // Highlight effect
    if (paymentSectionRef.current) {
      paymentSectionRef.current.classList.add('ring-4', 'ring-pink-300', 'ring-offset-4', 'transition-all', 'duration-500');
      setTimeout(() => {
        paymentSectionRef.current?.classList.remove('ring-4', 'ring-pink-300', 'ring-offset-4');
      }, 2000);
    }
  };

  return (
    <div className="max-w-5xl mx-auto pb-24 animate-in fade-in duration-500 w-full">
      <div className="mb-12">
        <h1 className="text-3xl font-serif text-plum-900 tracking-tight mb-2">Subscription</h1>
        <p className="text-slate-500">Manage your subscription and billing details.</p>
      </div>

      {/* Status Card */}
      <div className={`mb-12 rounded-2xl border p-6 flex items-center justify-between shadow-sm ${
        isActive ? 'bg-emerald-50 border-emerald-200' : 'bg-pink-50 border-pink-200'
      }`}>
        <div className="flex items-center space-x-4">
          <div className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${
            isActive ? 'bg-emerald-100 text-emerald-600' : 'bg-pink-100 text-pink-600'
          }`}>
            {isActive ? <CheckCircle2 className="w-6 h-6" /> : <XCircle className="w-6 h-6" />}
          </div>
          <div>
            <div className="flex items-center space-x-3 mb-1">
              <h2 className={`text-lg font-bold ${isActive ? 'text-emerald-900' : 'text-pink-900'}`}>
                {isActive ? "Active Subscription" : "Inactive Subscription"}
              </h2>
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider ${
                isActive ? 'bg-emerald-200 text-emerald-800' : 'bg-pink-200 text-pink-800'
              }`}>
                {isActive ? "Active" : "Inactive"}
              </span>
            </div>
            <p className={isActive ? 'text-emerald-700' : 'text-pink-700'}>
              {isActive 
                ? `Your access is valid until ${formattedExpiry}.` 
                : "Subscribe to access all questions."}
            </p>
          </div>
        </div>
      </div>

      {/* Pricing Plans */}
      <h2 className="text-2xl font-serif text-plum-900 mb-6">Pricing Plans</h2>
      
      {loadingSettings ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-plum-800"></div>
        </div>
      ) : plans.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-8 shadow-sm text-center mb-16">
          <p className="text-slate-500">No subscription plans available at the moment.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-16">
          {plans.map((plan, idx) => (
            <div key={idx} className={`bg-white rounded-3xl p-8 shadow-sm flex flex-col transition-colors relative ${plan.recommended ? 'border-2 border-plum-800 shadow-lg transform md:-translate-y-2' : 'border border-plum-200 hover:border-plum-400'}`}>
              {plan.recommended && (
                <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-plum-800 text-white px-4 py-1 rounded-full text-xs font-bold uppercase tracking-widest flex items-center space-x-1">
                  <Star className="w-3.5 h-3.5 fill-current" />
                  <span>Most Popular</span>
                </div>
              )}
              <h3 className="text-xl font-serif text-plum-800 mb-2">{plan.name}</h3>
              <div className="flex items-baseline mb-6">
                <span className="text-4xl font-bold text-plum-900">{plan.priceSDG.toLocaleString()}</span>
                <span className="text-slate-500 ml-2 font-medium">SDG</span>
              </div>
              <p className="text-slate-600 mb-8 flex-1">
                Full access for {plan.durationDays} days.
              </p>
              <button 
                onClick={scrollToPayment}
                className={`w-full py-3 px-4 rounded-xl font-bold uppercase tracking-widest text-sm transition-colors ${plan.recommended ? 'bg-plum-800 text-white hover:bg-plum-900 shadow-md' : 'bg-slate-100 text-slate-900 hover:bg-slate-200'}`}
              >
                Subscribe
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Payment Instructions */}
      <div ref={paymentSectionRef} className="bg-white rounded-3xl border border-slate-200 p-8 shadow-sm scroll-mt-24 rounded-lg">
        <h2 className="text-2xl font-serif text-plum-900 mb-2">Payment Instructions</h2>
        <p className="text-slate-500 mb-8">Follow these steps to activate your subscription.</p>

        <div className="space-y-8">
          {/* Step 1 */}
          <div className="flex items-start">
            <div className="w-8 h-8 rounded-full bg-plum-100 text-plum-800 font-bold flex items-center justify-center shrink-0 mt-0.5 mr-4">
              1
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900 mb-1">Choose your plan</h3>
              <p className="text-slate-600">Note the amount for the plan you selected above (20,000 SDG or 35,000 SDG).</p>
            </div>
          </div>

          {/* Step 2 */}
          <div className="flex items-start">
            <div className="w-8 h-8 rounded-full bg-plum-100 text-plum-800 font-bold flex items-center justify-center shrink-0 mt-0.5 mr-4">
              2
            </div>
            <div className="w-full">
              <h3 className="text-lg font-bold text-slate-900 mb-3">Pay to one of these bank accounts</h3>
              
              {loadingSettings ? (
                <div className="animate-pulse flex space-x-4">
                  <div className="h-24 bg-slate-100 rounded-xl flex-1"></div>
                  <div className="h-24 bg-slate-100 rounded-xl flex-1 hidden md:block"></div>
                </div>
              ) : bankAccounts.length === 0 ? (
                <p className="text-slate-500">No bank accounts configured.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {bankAccounts.map((bank, idx) => (
                    <div key={idx} className="bg-slate-50 rounded-xl p-4 border border-slate-100 flex items-center justify-between">
                      <div>
                        <p className="text-sm text-slate-500 font-medium mb-1">{bank.bankName}</p>
                        <p className="text-xl font-mono font-bold text-slate-900">{bank.accountNumber}</p>
                      </div>
                      <div className="relative">
                        <button 
                          onClick={() => handleCopy(bank.accountNumber, `bank-${idx}`)}
                          className="w-10 h-10 rounded-full bg-white border border-slate-200 flex items-center justify-center text-plum-800 hover:bg-pink-50 transition-colors"
                          title="Copy Account Number"
                        >
                          {copiedId === `bank-${idx}` ? <Check className="w-5 h-5 text-emerald-600" /> : <Copy className="w-5 h-5" />}
                        </button>
                        {copiedId === `bank-${idx}` && (
                          <span className="absolute -bottom-8 left-1/2 -translate-x-1/2 bg-emerald-100 text-emerald-800 text-xs font-bold px-2 py-1 rounded shadow-sm">
                            Copied!
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Step 3 */}
          <div className="flex items-start">
            <div className="w-8 h-8 rounded-full bg-plum-100 text-plum-800 font-bold flex items-center justify-center shrink-0 mt-0.5 mr-4">
              3
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900 mb-1">Add your name</h3>
              <p className="text-slate-600">Please include your <strong>full name</strong> in the payment comment or reference section so we can identify your transfer.</p>
            </div>
          </div>

          {/* Step 4 */}
          <div className="flex items-start">
            <div className="w-8 h-8 rounded-full bg-plum-100 text-plum-800 font-bold flex items-center justify-center shrink-0 mt-0.5 mr-4">
              4
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900 mb-3">Send your receipt</h3>
              <p className="text-slate-600 mb-4">Take a screenshot of your successful payment and send it to our support team.</p>
              
              <div className="flex flex-wrap gap-4">
                {contacts.whatsapp && (
                  <a 
                    href={`https://wa.me/${contacts.whatsapp.replace(/[^0-9]/g, '')}`} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="flex items-center space-x-2 bg-[#25D366] hover:bg-[#20bd5a] text-white px-5 py-2.5 rounded-xl font-medium transition-colors shadow-sm"
                  >
                    <MessageCircle className="w-5 h-5" />
                    <span>WhatsApp</span>
                  </a>
                )}
                
                {contacts.telegram && (
                  <a 
                    href={`https://t.me/${contacts.telegram.replace(/[^a-zA-Z0-9]/g, '')}`} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="flex items-center space-x-2 bg-[#229ED9] hover:bg-[#1e8cc0] text-white px-5 py-2.5 rounded-xl font-medium transition-colors shadow-sm"
                  >
                    <Send className="w-5 h-5" />
                    <span>Telegram</span>
                  </a>
                )}
              </div>

              <div className="mt-6 bg-pink-50 border-l-4 border-plum-800 p-4 rounded-r-xl">
                <p className="text-sm text-plum-900 font-medium">
                  Note: Your subscription will be activated within 24 hours after payment confirmation.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
