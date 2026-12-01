# ساخت واقعی corpus حقوقی حقوق‌یار

این pipeline متن قوانین هسته را از مخزن آرشیوی Lexifina/iran-law استخراج و به مدل حقوقی حقوق‌یار تبدیل می‌کند. خروجی در زمان CI/build در `legal-monitoring/corpus/generated/core-laws.json` ساخته می‌شود و officially_verified نیست.

منابع رسمی هدف برای تطبیق: qavanin.ir و rrk.ir و مرجع رسمی صادرکننده.

اصل مهم: متن تاریخی حذف یا overwrite نمی‌شود؛ هر نسخه باید مستقل نگهداری و به اصلاح/الحاق/نسخ مربوط متصل شود.
