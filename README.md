# Manpreet Sirohi portfolio + admin panel (Supabase)

Ye folder aapka poora portfolio hai. Design wahi hai, bas ab projects, tools aur page text admin page se badal sakte ho, aur visitors ke messages Supabase me save hote hain.

## Files

| File | Kaam |
|---|---|
| `index.html` | Aapka portfolio (design wahi, data Supabase se) |
| `blog.html` | Published blog posts ka alag page |
| `admin.html` | Admin page (login, projects, tools, page text, visitor message inbox, portfolio profile and settings) |
| `favicon.svg` | Browser tab icon |
| `sitemap.xml` | Search engines ke liye page list |
| `og-image.jpg` | Social sharing preview image |
| `manpreet-hero.jpg`, `manpreet-about.jpg` | Portfolio portraits |
| `config.js` | Supabase URL aur anon key (already filled) |
| `supabase.sql` | Tables, security rules (RLS), storage aur starter data banata hai |
| `blog.sql` | Blog posts table aur public/admin security rules banata hai |
| `seed-blog-posts.sql` | Portfolio ke liye 7 ready-to-publish blog posts add karta hai |
| `setpassword.sql` | Admin ka password reset karne ke liye (optional) |
| `sydney-immigration.jpg`, `zero-kata.jpg`, `studymate-ai.jpg` | 3 projects ke cover photos |
| `robots.txt` | Google ko batata hai ki admin page na dikhaye |

## Setup (ek baar)

1. **Supabase project banao:** supabase.com par free account, phir New project.
2. **SQL chalao:** Supabase me **SQL Editor -> New query**. `supabase.sql` ka poora code paste karo aur **Run** dabao. "Success" dikhna chahiye.
3. **Admin user banao:** **Authentication -> Users -> Add user -> Create new user**. Email `manpreetsirohi26@gmail.com` rakho (wahi, warna aap admin nahi maani jaogi), apna password daalo, aur **Auto Confirm User** on rakho.
4. **Naye signup band karo:** **Authentication -> Sign In / Providers** (ya Settings) me **Allow new users to sign up** ko **off** karo. Isse koi aur account nahi bana sakega.
5. **Key check karo:** `config.js` me aapki Supabase URL aur anon key already set hai. Agar naya project banaya hai to **Project Settings -> API** se URL aur **anon public key** copy karke wahan paste karo. Sirf **anon** key, kabhi **service_role** nahi.

Portfolio contact form se bheje gaye messages admin ke **Messages** tab me dikhte hain. Admin panel khula ho to inbox 15 seconds ke andar refresh hota hai; tab kholne ya refresh button dabane par bhi latest messages load hote hain.

### Blog setup

Supabase **SQL Editor -> New query** me [`blog.sql`](blog.sql) ka poora content paste karke **Run** karo. Portfolio ke liye 7 ready posts add karne ke liye [`seed-blog-posts.sql`](seed-blog-posts.sql) bhi SQL Editor me run karo. Posts live karne ke baad admin panel ke **Blog** tab se unhe edit, unpublish, ya delete kar sakte ho; sirf published posts alag `blog.html` page par dikhengi.

### Contact form 401/RLS error aa raha hai?

Supabase project me [`fix-contact-form.sql`](fix-contact-form.sql) ka poora content **SQL Editor -> New query** me paste karke **Run** karo. Isse:

- anonymous visitors ko `messages` table me insert permission milti hai
- sirf exact admin email ko messages read/delete karne ki permission milti hai
- PostgREST schema refresh hota hai

Phir portfolio form se ek test message bhejo aur admin panel ke **Messages** tab ko refresh karo.

### Password bhool gaye?

Supabase **SQL Editor** me `setpassword.sql` paste karke Run karo. Password `Admin@12345` set ho jayega (baad me badal lena).

## Apne computer par test karna (Codespace me)

Terminal me:
```
python3 -m http.server 8000
```
Ports tab me 8000 par "Open in Browser" dabao. Portfolio khulega. Address ke aakhir me `/admin.html` jodo to admin page khulega.

## Online daalna (Vercel)

1. Is folder ki saari files (jpg covers ke saath) GitHub repo me daalo.
2. Vercel me **Add New Project** se repo import karo. Koi build setting nahi chahiye.
3. Online link par `/admin.html` kholo aur login karo.

## Dhyan rakhna

- **service_role key** kabhi website, GitHub ya kisi ko mat dena.
- Live SEO domain: `https://manpreet-portfolio-six.vercel.app/` is `index.html`, `robots.txt`, aur `sitemap.xml` me configured hai.
- Profile photo setting sirf isi browser me save hoti hai; doosre browser/device par ise phir se set karna hoga.
- Security rules `supabase.sql` me hain. Unhe mat hatana, warna data khula ho jaayega.
- Agar Supabase ya config.js sahi nahi hai, to portfolio apna purana content hi dikhata hai, kuch toot'ta nahi.
- Admin me kisi project ko delete karne par uski photo storage me bachi rehti hai (free space ke liye kabhi kabhi Storage me saaf kar sakti ho).
- Free plan ki limits badalti rehti hain, supabase.com par check kar lena.
