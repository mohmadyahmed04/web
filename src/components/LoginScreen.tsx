"use client";

import React, { useState } from "react";
import { Lock, Mail, Snowflake, ShieldCheck, ArrowLeft, UserPlus, CheckCircle2 } from "lucide-react";

interface LoginScreenProps {
  onSuccess: () => void;
}

const LEADERSHIP_ACCOUNTS = [
  { role: "CEO — Full Access", roleAr: "Mostafa Halel (CEO)", email: "mostafa.halel@subzerox.eg" },
  { role: "CMO & CTO", roleAr: "Ahmed Mohamady (CMO & CTO)", email: "ahmed.mohamady@subzerox.eg" },
];

export function LoginScreen({ onSuccess }: LoginScreenProps) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("mostafa.halel@subzerox.eg");
  const [password, setPassword] = useState("SubZeroX@2026");

  // Gmail Registration fields
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regJob, setRegJob] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regSuccess, setRegSuccess] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "بيانات الدخول غير صحيحة");
        return;
      }
      onSuccess();
    } catch {
      setError("تعذر الاتصال بالخادم");
    } finally {
      setLoading(false);
    }
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setRegSuccess(null);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: regName,
          email: regEmail,
          jobTitle: regJob,
          password: regPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "تعذر إرسال طلب التسجيل");
        return;
      }
      setRegSuccess(data.message);
      setRegName("");
      setRegEmail("");
      setRegJob("");
      setRegPassword("");
    } catch {
      setError("تعذر الاتصال بالخادم");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#0B1220] text-[#F8FAFC]">
      <div className="w-full max-w-4xl grid md:grid-cols-12 gap-6 items-stretch">
        {/* Brand Identity Panel */}
        <div className="md:col-span-5 szx-card p-7 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-lg bg-[#38BDF8]/15 border border-[#38BDF8]/40 flex items-center justify-center text-[#38BDF8]">
                <Snowflake className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-lg font-bold tracking-tight text-[#F8FAFC]">SUB ZERO X OS</h1>
                <p className="text-xs text-[#38BDF8] font-medium">From Strategy to Execution.</p>
              </div>
            </div>

            <h2 className="text-xl font-semibold mb-3 leading-snug">
              نظام التشغيل الاستراتيجي للمصنع والمبيعات B2B
            </h2>
            <p className="text-sm text-[#94A3B8] leading-relaxed mb-6">
              البيئة التشغيلية اليومية الموحدة للإدارة التنفيذية والتسويق والمبيعات والمالية — من الرؤية والأهداف إلى خط أنابيب المبيعات والتحصيل الفعلي.
            </p>

            <div className="space-y-2.5 text-xs text-[#CBD5E1]">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#22C55E] shrink-0" />
                <span>أمان Zero-Trust وصلاحيات منفصلة لكل دور</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#22C55E] shrink-0" />
                <span>تسجيل أعضاء الفريق بالـ Gmail بموافقة CEO / CMO-CTO</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#22C55E] shrink-0" />
                <span>بيانات SUB ZERO X الحقيقية وسجل تدقيق غير قابل للتعديل</span>
              </div>
            </div>
          </div>

          <div className="pt-6 mt-6 border-t border-[#1F2A40] text-[11px] text-[#64748B] flex items-center justify-between">
            <span>Commercial Refrigeration — Egypt</span>
            <span>EGP • Africa/Cairo</span>
          </div>
        </div>

        {/* Auth Panel */}
        <div className="md:col-span-7 szx-card p-7">
          <div className="flex gap-2 mb-5 border-b border-[#1F2A40] pb-3">
            <button
              type="button"
              onClick={() => { setMode("login"); setError(null); }}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition ${
                mode === "login" ? "bg-[#38BDF8] text-[#0B1220]" : "bg-[#172033] text-[#CBD5E1]"
              }`}
            >
              تسجيل الدخول
            </button>
            <button
              type="button"
              onClick={() => { setMode("register"); setError(null); setRegSuccess(null); }}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition flex items-center gap-1.5 ${
                mode === "register" ? "bg-[#38BDF8] text-[#0B1220]" : "bg-[#172033] text-[#CBD5E1]"
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>تسجيل جديد بالـ Gmail (بموافقة الإدارة)</span>
            </button>
          </div>

          {mode === "login" ? (
            <>
              <h2 className="text-lg font-semibold mb-1">الدخول إلى مساحة العمل</h2>
              <p className="text-xs text-[#64748B] mb-4">
                أدخل بريدك الإلكتروني وكلمة المرور للدخول
              </p>

              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-xs text-[#94A3B8] mb-1.5">البريد الإلكتروني</label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#64748B] absolute top-2.5 right-3" />
                    <input
                      id="login-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="szx-input w-full pr-9 text-left"
                      dir="ltr"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-[#94A3B8] mb-1.5">كلمة المرور</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#64748B] absolute top-2.5 right-3" />
                    <input
                      id="login-password"
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="szx-input w-full pr-9 text-left"
                      dir="ltr"
                    />
                  </div>
                </div>

                {error && (
                  <div className="p-2.5 rounded-md bg-[#EF4444]/15 border border-[#EF4444]/40 text-xs text-[#FCA5A5]">
                    {error}
                  </div>
                )}

                <button
                  id="login-submit"
                  type="submit"
                  disabled={loading}
                  className="szx-btn-primary w-full py-2.5 flex items-center justify-center gap-2 text-sm"
                >
                  <span>{loading ? "جاري التحقق..." : "دخول إلى النظام"}</span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
              </form>

              {/* Leadership Accounts Quick Select */}
              <div className="mt-6 pt-5 border-t border-[#1F2A40]">
                <p className="text-[11px] text-[#64748B] mb-2.5 font-medium">
                  حسابات القيادة التنفيذية (كلمة المرور الافتراضية: <code className="text-[#38BDF8]">SubZeroX@2026</code>)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {LEADERSHIP_ACCOUNTS.map((acc) => (
                    <button
                      key={acc.email}
                      type="button"
                      onClick={() => {
                        setEmail(acc.email);
                        setPassword("SubZeroX@2026");
                      }}
                      className={`text-right px-3 py-2.5 rounded-md border text-xs transition cursor-pointer ${
                        email === acc.email
                          ? "bg-[#38BDF8]/15 border-[#38BDF8]/60 text-[#F8FAFC]"
                          : "bg-[#172033] border-[#1F2A40] text-[#CBD5E1] hover:border-[#38BDF8]/40"
                      }`}
                    >
                      <div className="font-bold">{acc.roleAr}</div>
                      <div className="text-[10px] text-[#38BDF8] mt-0.5" dir="ltr">
                        {acc.email}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <>
              <h2 className="text-lg font-semibold mb-1">طلب الانضمام بحساب Gmail</h2>
              <p className="text-xs text-[#64748B] mb-4">
                يظل الحساب معلقاً (Pending) ولا يمكنه رؤية أي بيانات حتى موافقة <strong>Mostafa Halel (CEO)</strong> أو <strong>Ahmed Mohamady (CMO &amp; CTO)</strong>.
              </p>

              <form onSubmit={handleRegister} className="space-y-3">
                <input
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="الاسم الكامل *"
                  className="szx-input w-full"
                  required
                />
                <input
                  type="email"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="example@gmail.com *"
                  className="szx-input w-full text-left"
                  dir="ltr"
                  required
                />
                <input
                  value={regJob}
                  onChange={(e) => setRegJob(e.target.value)}
                  placeholder="المسمى الوظيفي (مثال: مسؤول مبيعات / تسويق / إنتاج)"
                  className="szx-input w-full"
                />
                <input
                  type="password"
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="كلمة المرور (8 أحرف على الأقل) *"
                  className="szx-input w-full text-left"
                  dir="ltr"
                  minLength={8}
                  required
                />

                {error && (
                  <div className="p-2.5 rounded-md bg-[#EF4444]/15 border border-[#EF4444]/40 text-xs text-[#FCA5A5]">
                    {error}
                  </div>
                )}

                {regSuccess && (
                  <div className="p-3 rounded-md bg-[#22C55E]/15 border border-[#22C55E]/40 text-xs text-[#86EFAC] flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{regSuccess}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="szx-btn-primary w-full py-2.5 text-sm"
                >
                  {loading ? "جاري إرسال الطلب..." : "إرسال طلب التسجيل للموافقة"}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
