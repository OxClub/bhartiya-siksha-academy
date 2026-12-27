SETUP
0. schema.sql, schema2.sql, phir supabase/schema3.sql isi order me chalayein.
1. supabase.com par project banayein. SQL Editor me supabase/schema.sql ek baar chalayein.
2. config.js me Project URL aur anon key daalein.
3. Authentication > URL Configuration me site URL aur .../portal.html add karein.
4. Logo assets/logo.png me rakhein. Folder Netlify par upload karein; Forms detection ON karein.
5. Pehla admin: portal par register karein, phir SQL Editor me:
   update profiles set role='admin' where id=(select id from auth.users where email='AAPKA_EMAIL');

TEST: student, teacher, admin ke 3 alag account banakar har panel check karein.

BANA HAI (abhi live database par test nahi hua): register, login, password reset,
lessons, progress, teacher draft, admin publish/role/announcement, support ticket.
BAAKI: tests/quiz, assignments, payments, file upload, search, bookmarks, notifications,
chapter/topic pages, courses/enrolment, ticket reply, CMS/FAQ editor, audit log,
privacy/terms, sitemap/SEO.

UPDATE: schema.sql ke BAAD supabase/schema2.sql chalayein.
Naya: assignments + marks, tests (server par scoring, ek attempt), lesson search,
bookmarks, payment history, privacy/terms (draft).
Note: abhi har logged-in student ko sabhi class ke assignments/tests dikhte hain.

PAYMENT (aapko jodna hai): server function me price server par tay karke orders me
'pending' row banayein; webhook ka signature verify karein; event id payment_events me
daalein (duplicate roke); tabhi status 'paid' karein. service_role key sirf server par.
Paid lesson lock aur enrolment abhi nahi bana hai.
Refund policy payment shuru karne se pehle banayein.

AB BHI BAAKI: enrolment/courses, file upload, notifications, chapter/topic pages,
ticket reply, CMS/FAQ editor, audit log, teacher applications, sitemap/SEO, payment code.
