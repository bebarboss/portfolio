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

## Phase 2

- **Render โพสต์ด้วย React node** (`src/components/PostContent.tsx`) แทน `generateHTML` + DOMPurify: ไม่มี HTML string จึงไม่ต้อง sanitize และไม่ดึง Tiptap/ProseMirror เข้า bundle สาธารณะ URL ของลิงก์/รูปผ่าน `safeUrl` (อนุญาตแค่ http(s), mailto, path ในเว็บ)
- **จัดกลุ่มเนื้อหาเป็น `section.article__block` ทุกครั้งที่เจอ H2** เพื่อให้ markup ตรงกับหน้าเดิมทุกตัวอักษร (ตรวจแล้วด้วยการเทียบ HTML กับ `before-phase-2`)
- **Syntax highlight โหลดแบบ lazy** (`src/components/highlight.ts`, lowlight + ภาษา common) แสดงโค้ดธรรมดาก่อนแล้วค่อยใส่สี ธีมสีของ token อยู่ใน `src/styles/cms.css` ใช้ทั้งหน้าเว็บและ editor
- **Fallback**: ไม่มี Supabase → ใช้ `content.ts` ทันทีไม่มี loading; มี Supabase แต่ error หรือยังไม่มีโพสต์ published เลย → `content.ts` หน้า detail ที่หา slug ไม่เจอจะ fallback เฉพาะตอนฐานข้อมูลยังว่าง ไม่งั้นโพสต์ที่ unpublish แล้วจะยังโผล่จาก `content.ts`
- **Skeleton อยู่นอก `SectionReveal`** แล้วค่อย mount `SectionReveal` พร้อมการ์ดจริง เพราะ framer-motion ไม่ animate ลูกที่ mount ทีหลัง (การ์ดค้างที่ opacity 0)
- **`/admin/posts/new` กับ `/admin/posts/:id` ใช้ route เดียว** (`posts/:id`, id = `new`) พอบันทึกครั้งแรกจะ insert แล้วเปลี่ยน URL เป็น id จริงโดยฟอร์มไม่ถูก remount
- **โพสต์ใหม่ถูกสร้างตอน autosave ครั้งแรกที่มี title** (ยังไม่มี title = ยังไม่บันทึก) การอัปโหลดรูปจะบันทึกโพสต์ก่อนเพื่อให้ได้ `post_id` สำหรับ path
- **ตรวจ slug ซ้ำตอนบันทึก** (query `posts` ด้วย slug ที่ id ไม่ใช่ตัวเอง) และมี unique constraint ในฐานข้อมูลเป็นด่านสุดท้าย
- **เตือนก่อนออกจากหน้า** ใช้ `beforeunload` สำหรับปิดแท็บ/รีเฟรช ส่วนการกดลิงก์ในแอดมิน (ซึ่ง `BrowserRouter` บล็อกไม่ได้ ต้องใช้ data router) จะ flush autosave ทันทีแทนการเตือน
- **ลากเรียงลำดับได้เฉพาะแท็บ "ทั้งหมด"** การเรียงในรายการที่กรองอยู่กำกวม บันทึกเป็น `sort_order` = 0..n-1 ของทุกโพสต์
- **Publish ครั้งแรกตั้ง `published_at`** unpublish แล้ว publish ใหม่จะคงค่าเดิมไว้
- **Link ใน toolbar เป็นช่องกรอกในหน้า** ไม่ใช้ `window.prompt`
- **GIF/SVG อัปโหลดตามเดิม** ไม่แปลงเป็น WebP (canvas จะทำให้ GIF หยุดเคลื่อนไหว)
- **สคริปต์ย้ายข้อมูล** import `content.ts` ผ่าน Node module hook (`scripts/image-loader.mjs`) ที่แปลง `import x from '*.png'` เป็น path ของไฟล์จริง รูปเก็บที่ `posts/{id}/cover-{file}` และ `posts/{id}/workflow-{file}` (ชื่อคงที่ + upsert แทน `{timestamp}-` เพื่อให้รันซ้ำแล้วไม่เกิดไฟล์ซ้ำ) และอัปโหลดไฟล์ต้นฉบับโดยไม่ย่อ มี `--dry-run`
- **`npm test` เรียกผ่าน `scripts/test.mjs`** บน Windows ถ้า cwd ขึ้นต้นด้วยไดรฟ์ตัวเล็ก (`e:\`) Vitest จะโหลดตัวเองซ้ำสองชุดแล้วทุก suite พัง สคริปต์นี้เปลี่ยนเป็นตัวใหญ่ก่อนรัน
