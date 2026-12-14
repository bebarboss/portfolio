# Setup: Supabase + Admin

ทำตามลำดับนี้ครั้งเดียวต่อหนึ่งโปรเจกต์ Supabase

## 1. สร้างโปรเจกต์ Supabase

1. เข้า <https://supabase.com/dashboard> แล้วกด **New project**
2. ตั้งชื่อ เลือก region ใกล้ผู้ใช้ (เช่น Singapore) และตั้งรหัสผ่านฐานข้อมูล
3. เมื่อสร้างเสร็จ ไปที่ **Project Settings → API** แล้วจดค่า:
   - **Project URL** → `VITE_SUPABASE_URL`
   - **anon public key** → `VITE_SUPABASE_ANON_KEY`
   - **service_role key** → `SUPABASE_SERVICE_ROLE_KEY` (ห้ามใส่ใน frontend และห้าม commit)

## 2. ตั้งค่า environment

```bash
cp .env.example .env.local
```

แก้ `.env.local`:

```
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...
VITE_ADMIN_EMAIL=you@example.com
SUPABASE_SERVICE_ROLE_KEY=eyJ...   # ใช้เฉพาะสคริปต์ย้ายข้อมูล
```

`.env.local` ถูก ignore ด้วย `*.local` ใน `.gitignore` แล้ว

ถ้าไม่ตั้งค่าเลย เว็บสาธารณะยังทำงานได้ โดยใช้ข้อมูลจาก `src/data/content.ts`

## 3. รัน SQL

1. ไปที่ **SQL Editor → New query**
2. คัดลอกทั้งไฟล์ `supabase/migrations/0001_init.sql` มาวาง แล้วกด **Run**
   - สร้างตาราง `posts`, `pages`, `admins`, trigger `updated_at`, ฟังก์ชัน `is_admin()`, RLS
   - สร้าง bucket `media` (public read) และ policy ให้แอดมินเท่านั้นที่อัปโหลด/แก้/ลบได้

(ถ้าใช้ Supabase CLI: `supabase link --project-ref <ref>` แล้ว `supabase db push`)

## 4. เพิ่มอีเมลแอดมิน

ใน SQL Editor:

```sql
insert into public.admins (email) values ('you@example.com') on conflict do nothing;
```

อีเมลนี้ต้องตรงกับ `VITE_ADMIN_EMAIL` ตาราง `admins` คือด่านจริง (RLS) ส่วน `VITE_ADMIN_EMAIL` ใช้แค่ซ่อน UI

## 5. Storage bucket

SQL ในข้อ 3 สร้าง bucket `media` ให้แล้ว ตรวจได้ที่ **Storage**: ต้องมี bucket `media` ที่เป็น **Public**
ถ้าไม่มี (เช่น สิทธิ์ SQL ไม่พอ) ให้กด **New bucket** ตั้งชื่อ `media` และเปิด **Public bucket** แล้วรัน
ส่วน `create policy ... on storage.objects` ในไฟล์ migration อีกครั้ง

path ของไฟล์:
- รูปในโพสต์: `posts/{post_id}/{timestamp}-{filename}.webp`
- รูปในหน้า: `pages/{page_slug}/{timestamp}-{filename}.webp`

## 6. ตั้ง redirect URL ของ Auth

ไปที่ **Authentication → URL Configuration**

- **Site URL**: URL เว็บจริง เช่น `https://your-domain.com`
- **Redirect URLs**: เพิ่มทุกที่ที่ใช้ล็อกอิน
  - `http://localhost:5173/admin`
  - `https://your-domain.com/admin`

ที่ **Authentication → Providers → Email** ต้องเปิด Email ไว้ (magic link ใช้ provider นี้)
แนะนำให้ปิด **Allow new users to sign up** หลังจากล็อกอินครั้งแรกแล้ว เพื่อไม่ให้คนอื่นสร้างบัญชีได้
(ถึงสร้างได้ก็ไม่มีสิทธิ์เขียน เพราะ RLS ดูจากตาราง `admins`)

## 7. ทดสอบ

```bash
npm install
npm run dev
```

เปิด <http://localhost:5173/admin> → ถูกพาไป `/admin/login` → ใส่อีเมล → กดลิงก์ในอีเมล → กลับมาที่ `/admin/posts`

## 8. ย้ายผลงานเดิมเข้าฐานข้อมูล (Phase 2)

```bash
npx tsx scripts/migrate-projects.ts
```

สคริปต์อ่าน `.env.local` ใช้ `SUPABASE_SERVICE_ROLE_KEY` อัปโหลดรูปขึ้น `media` และ upsert โพสต์ทั้ง 7 ชิ้นตาม `slug` รันซ้ำได้

ทดลองก่อนได้ด้วย `npm run migrate:projects -- --dry-run` (ไม่ต้องมี key)

## 9. แก้หน้า Home แบบลากวาง (Phase 3)

เปิด `/admin/pages/home` (เมนู **Pages**)

- ครั้งแรกจะเห็นหน้า Home เดิม (Hero + Topic banner 6 อัน) ถ้ายังไม่เคย publish หน้าเว็บจริงยังใช้หน้าเดิมจากโค้ด
- ลาก block จากแถบซ้ายลงหน้า คลิก block เพื่อแก้ค่าที่แถบขวา ปุ่มบน block ใช้ Duplicate / Delete ลากเรียงลำดับได้ทั้งในหน้าและใน **Outline**
- **Columns** มีช่อง 2–3 คอลัมน์ ลาก block อื่นลงไปในแต่ละคอลัมน์ได้
- field รูป: อัปโหลด (ขึ้น `media/pages/home/…`), วาง URL หรือเลือกรูปที่มากับเว็บ
- **Save draft** เก็บลง `pages.draft` หน้าเว็บจริงยังไม่เปลี่ยน · **Publish** เอาไปแสดงบน `/` · **Discard draft** ทิ้ง draft แล้วกลับไปเป็นเวอร์ชันที่ publish อยู่
- ถ้าอยากกลับไปใช้หน้า Home เดิมจากโค้ด ลบแถวนี้ใน Supabase: `delete from public.pages where slug = 'home';`

## 10. คำสั่งที่ใช้บ่อย

| คำสั่ง | ทำอะไร |
|---|---|
| `npm run dev` | รันเว็บ |
| `npm run lint` / `npm run build` | ต้องผ่านก่อน push |
| `npm test` | unit test (Vitest) |
| `npm run migrate:projects` | ย้าย projects จาก `content.ts` เข้า Supabase |
