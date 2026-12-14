# Decisions

เรื่องที่ SPEC ไม่ได้ระบุ และทางที่เลือก

## Phase 1

- **Supabase ไม่ได้ตั้งค่า** → `src/lib/supabase.ts` export `supabase` เป็น `null` แทนการ throw เว็บสาธารณะจึงยังรันได้และ fallback ไป `content.ts` ส่วนหน้า login แสดงข้อความให้ไปตั้งค่า
- **`VITE_ADMIN_EMAIL` ว่าง** → UI ยอมให้ผู้ใช้ที่ล็อกอินแล้วทุกคนเข้าแอดมินได้ เพราะด่านจริงคือ RLS (`admins`) ถ้าไม่ใช่แอดมินจริง ทุกการเขียนจะถูกปฏิเสธ
- **เทียบอีเมลแบบไม่สนตัวพิมพ์** ทั้งใน `is_admin()` (ใช้ `lower()`) และฝั่ง client
- **`is_admin()`** ตั้ง `set search_path = public` เพราะเป็น `security definer` (แนวทางความปลอดภัยของ Postgres)
- **Migration รันซ้ำได้** ใช้ `if not exists` / `drop policy if exists` และสร้าง bucket `media` กับ storage policy ไว้ในไฟล์เดียวกัน
- **ไม่แยก `page_drafts`** (ตัวเลือกในสเปก) เพราะ draft ของหน้าเป็นแค่ layout ที่ยังไม่ publish ไม่ใช่ข้อมูลลับ
- **Admin เป็น chunk แยก**: `src/admin/AdminApp.tsx` ถูก `React.lazy` จาก `App.tsx`; `AuthProvider` และ `admin.css` อยู่ใน chunk นั้นเท่านั้น
- **noindex**: `AdminApp` เพิ่ม `<meta name="robots" content="noindex">` ตอน mount และลบตอนออก (SPA ไม่มี head แยกต่อ route)
- **Magic link** ใช้ `emailRedirectTo = {origin}/admin` และ `shouldCreateUser: true` (ล็อกอินครั้งแรกต้องสร้างบัญชี) คำแนะนำให้ปิด sign up ภายหลังอยู่ใน `docs/SETUP.md`
