"use client";

import React, { useState } from "react";
import { Lock, Mail, Snowflake, ShieldCheck, ArrowLeft } from "lucide-react";

interface LoginScreenProps {
  onSuccess: () => void;
}

const DEMO_ACCOUNTS = [
  { role: "CEO", roleAr: "المدير التنفيذي", email: "ceo@subzerox.eg" },
  { role: "CMO", roleAr: "مدير التسويق والنمو", email: "cmo@subzerox.eg" },
  { role: "Sales Mgr", roleAr: "مدير المبيعات", email: "sales@subzerox.eg" },
  { role: "Finance", roleAr: "المالية والتكاليف", email: "finance@subzerox.eg" },
  { role: "Marketing", roleAr: "أخصائي التسويق", email: "marketing@subzerox.eg" },
  { role: "Employee", roleAr: "منسق الإنتاج", email: "employee@subzerox.eg" },
  { role: "Admin", roleAr: "مدير النظام", email: "admin@subzerox.eg" },
];

export function LoginScreen({ onSuccess }: LoginScreenProps) {
  const [email, setEmail] = useState("ceo@subzerox.eg");
  const [password, setPassword] = useState("SubZeroX@2026");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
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
                <span>تحقق حقيقي بالصلاحيات (RBAC) وسجل تدقيق كامل</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#22C55E] shrink-0" />
                <span>بيانات حقيقية مستوردة من ملفات SUB ZERO X الأربعة</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#22C55E] shrink-0" />
                <span>فصل كامل بين النتائج الفعلية والأهداف والافتراضات</span>
              </div>
            </div>
          </div>

          <div className="pt-6 mt-6 border-t border-[#1F2A40] text-[11px] text-[#64748B] flex items-center justify-between">
            <span>Commercial Refrigeration — Egypt</span>
            <span>EGP • Africa/Cairo</span>
          </div>
        </div>

        {/* Sign In Form Panel */}
        <div className="md:col-span-7 szx-card p-7">
          <h2 className="text-lg font-semibold mb-1">تسجيل الدخول إلى مساحة العمل</h2>
          <p className="text-xs text-[#64748B] mb-5">
            أدخل بيانات حسابك أو اختر أحد الأدوار التجريبية لاختبار الصلاحيات
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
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

          {/* Quick Role Switcher for Testing RBAC */}
          <div className="mt-6 pt-5 border-t border-[#1F2A40]">
            <p className="text-[11px] text-[#64748B] mb-2.5 font-medium">
              حسابات تجريبية لاختبار الأدوار والصلاحيات (كلمة المرور: <code className="text-[#38BDF8]">SubZeroX@2026</code>)
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword("SubZeroX@2026");
                  }}
                  className={`text-right px-2.5 py-2 rounded-md border text-xs transition cursor-pointer ${
                    email === acc.email
                      ? "bg-[#38BDF8]/15 border-[#38BDF8]/60 text-[#F8FAFC]"
                      : "bg-[#172033] border-[#1F2A40] text-[#CBD5E1] hover:border-[#38BDF8]/40"
                  }`}
                >
                  <div className="font-semibold">{acc.roleAr}</div>
                  <div className="text-[10px] text-[#64748B] truncate" dir="ltr">
                    {acc.role}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
