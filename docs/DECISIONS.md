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

## Phase 3

- **Puck `@puckeditor/core` 0.24** (ชื่อแพ็กเกจใหม่ของ `@measured/puck`) หน้าเว็บสาธารณะใช้ `Render` จาก `@puckeditor/core/rsc` ซึ่งไม่มีตัว editor ส่วน `<Puck>` และ CSS ของมันอยู่ใน chunk แอดมินเท่านั้น (ตรวจ `dist/assets/index-*.js` แล้วไม่มี editor, Tiptap, ProseMirror, dnd-kit)
- **RichText block เก็บเป็น Tiptap JSON** และ render ด้วย `PostContent` ตัวเดียวกับโพสต์ แก้ใน sidebar ด้วย `TiptapEditor` ตัวเดียวกับหน้าโพสต์ (โหลดแบบ lazy) ไม่ใช้ field `richtext` ของ Puck เพราะต้องโหลด Tiptap ตอน render หน้าเว็บ
- **custom field (รูป, rich text) เป็น lazy import** จาก `src/admin/puck/*` config ที่หน้าเว็บ import จึงมีแค่ stub
- **รูปที่มากับเว็บเก็บเป็น `asset:<key>`** (เช่น `asset:topic/about`) แล้วแปลงเป็น URL ตอน render (`src/lib/assets.ts`) เพราะชื่อไฟล์จาก Vite มี hash ที่เปลี่ยนทุก build ถ้าเก็บ URL ตรงๆ ในฐานข้อมูล รูปจะเสียหลัง deploy ใหม่
- **ใน editor ปิดทั้ง parallax, reveal-on-scroll และ autoplay ของ spotlight** (`EditingContext` จาก `puck.isEditing`) ไม่ใช่แค่ parallax เพราะ reveal ใน iframe ทำให้ block ค้างที่ opacity 0 ระหว่างลาก
- **Publish = copy ข้อมูลใน editor ไป `published` และล้าง `draft` เป็น null** (สองค่านี้เท่ากันแล้ว) editor เปิดด้วย `draft ?? published ?? defaultHomeData`
- **ปุ่ม Save draft / Publish / Discard อยู่ในแถบของเราเหนือ Puck** และซ่อนปุ่ม Publish ในตัวของ Puck (override `headerActions`) Discard ใช้ modal ในหน้า เตือนก่อนปิดแท็บเมื่อมีการแก้ที่ยังไม่บันทึก (เทียบ JSON กับที่บันทึกล่าสุด)
- **ข้อมูลจากฐานข้อมูลถูกตรวจก่อน render** (`normalizePageData`): ไม่ใช่ข้อมูล Puck → ใช้หน้าเดิม, block ที่ build นี้ไม่รู้จัก (รวมใน slot) ถูกตัดทิ้ง และมี error boundary ถ้า render พังก็กลับไปหน้าเดิม
- **ระหว่างโหลด `/`** (มี Supabase) แสดง `<main>` ว่างสั้นๆ แทนการโชว์หน้าเดิมก่อนแล้วสลับ เพื่อไม่ให้แอนิเมชันเล่นซ้ำและหน้ากระพริบ ถ้าไม่ได้ตั้ง Supabase จะแสดงหน้าเดิมทันที
- **`ClassicHome` = หน้า Home เดิม** ประกอบจาก `HomeHero` + `TopicBanner` ตัวเดียวกับที่ block ใช้ มี test ยืนยันว่า `Render` ของ `defaultHomeData` ได้ HTML เท่ากับ `ClassicHome` ทุกตัวอักษร
- **component ที่แยกออกมา**: `HomeHero`, `TopicBanner`, `SkillsSection`, `CertsSection`, `PostList` (ใช้ทั้งหน้า `/projects` และ `LatestPosts`), `FeaturedSpotlight` รับ `items`/`intervalMs` (ค่าเริ่มต้น = `topics`, 5.5 วิ) หน้าเดิมเรียก component ตัวเดียวกันและ HTML ไม่เปลี่ยน
- **`heading` ของ Skills/Certs ว่างได้** ว่าง = ไม่มีหัวข้อ (เหมือนหน้าเดิม) มีค่า = `h2.section__title`
- **LatestPosts layout**: `grid` = 2 คอลัมน์แบบหน้า `/projects`, `list` = คอลัมน์เดียวกว้าง 46rem
- **ลิงก์ใน block** ผ่าน `SmartLink`: path ในเว็บใช้ router `Link`, http(s) เปิดแท็บใหม่, ค่าที่ไม่ปลอดภัย (`javascript:` ฯลฯ) แสดงเป็นข้อความ
- **CSS ใหม่ของ block** อยู่ที่ `src/styles/blocks.css` ส่วน editor อยู่ใน `src/styles/admin.css` CSS ของเว็บเข้า iframe ของ Puck ผ่าน `iframe.syncHostStyles` และใช้ `no-external.css` ของ Puck (ไม่โหลดฟอนต์ Inter จาก CDN)
- **`usePuckPage(slug, Fallback, mainClassName)`** อยู่ที่ `src/blocks/usePuckPage.tsx` เปิดใช้เฉพาะ `home` (`editablePages` ใน `src/blocks/pageData.ts`)

## Phase 4

- **about, skills, contact ลากวางได้** ด้วย `usePuckPage` ตัวเดียวกับ Home ค่าเริ่มต้นของแต่ละหน้าคือ `PageHero` + block ของ section เดิม (`About`, `Skills`, `Contact`) มี test ยืนยันว่า HTML ตรงกับหน้าเดิมทุกตัวอักษร (`src/blocks/blocks.test.tsx`)
- **block ใหม่ `About` และ `Contact`** ข้อมูลยังมาจาก `content.ts` (เหมือน `Skills`/`Certs`) แก้ได้เฉพาะสิ่งที่เคย hard-code ในหน้า: ตัวเลข stat ของ About และการซ่อน/แสดงอัลบั้มรูป Contact ไม่มี field (เบอร์/อีเมลแก้ใน `content.ts` ที่เดียว)
- **ข้อความหัวหน้า (eyebrow/title/lead) ของ about/skills/contact ย้ายไป `pageHeroes` ใน `content.ts`** ใช้ทั้งหน้าเดิมและค่าเริ่มต้นของ layout จะได้ไม่ซ้ำสองที่ stat ของ About ย้ายไป `aboutStats` เช่นกัน
- **หน้า `/admin/pages`** แสดงทุกหน้าที่แก้ได้พร้อมสถานะ (หน้าเดิม / Draft / Published) แทนการลิงก์ตรงไป `home`
- **หน้า 404** (`src/pages/NotFound.tsx`) อยู่ใน `Layout` ใช้หน้าตา `page-hero` เดิม ใส่ `noindex` และ title `404 · NAVARIT` ใช้ทั้ง route ที่ไม่มีอยู่และ `/projects/<slug>` ที่ไม่พบ (เดิม redirect ไป `/projects`) ไม่มี status code 404 จริงเพราะเป็น SPA
- **SPA fallback ทำทั้ง Vercel และ Netlify** เพราะ repo ยังไม่ระบุว่า deploy ที่ไหน (`vercel.json`, `public/_redirects`) และใส่ `X-Robots-Tag: noindex` ให้ `/admin/*` ที่ระดับ HTTP ด้วย
- **ไม่ทำ prerender `/projects/:slug`** (ตัวเลือกในสเปก) ต้องเพิ่มขั้น build ที่ดึงข้อมูลจาก Supabase และ SSR ของ framer-motion/router เกินขอบเขตงานนี้ meta title/description ยังตั้งฝั่ง client ด้วย `useDocumentMeta`
- **ภาพหน้าจอแอดมินใน `docs/screenshots/`** ถ่ายจาก dev server กับ Supabase จำลอง (ข้อมูลตัวอย่าง อีเมล `admin@example.com`) เก็บเป็น WebP เพื่อไม่ให้ repo ใหญ่

