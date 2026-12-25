# Manpreet Sirohi portfolio + admin panel (Supabase)

Ye folder aapka poora portfolio hai. Design wahi hai, bas ab projects, tools aur page text admin page se badal sakte ho, aur visitors ke messages Supabase me save hote hain.

## Files

| File | Kaam |
|---|---|
| `index.html` | Aapka portfolio (design wahi, data Supabase se) |
| `blog.html` | Published blog posts ka alag page |
| `admin.html` | Admin page (login, projects, AI-assisted blog workflow, tools, page text, inbox, profile and settings) |
| `api/blog/[slug].js` | Server-rendered article pages with per-post SEO metadata and canonical URLs |
| `api/sitemap.js` | Dynamic sitemap for published, indexable blog posts |
| `api/cron/blog-agent.js` | Daily server-side Groq blog agent; saves Draft or publishes based on admin settings |
| `api/admin/blog-auto.js` | Protected admin Run Now route; verifies the existing Supabase login |
| `lib/blog-utils.js` | Shared article rendering helpers |
| `vercel.json` | Vercel routes for `/blog/<slug>` and `/sitemap.xml` |
| `favicon.svg` | Browser tab icon |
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

### Blog Agent setup aur use

1. Supabase **SQL Editor -> New query** me [`blog.sql`](blog.sql) ka latest poora content dobara paste karke **Run** karo. Ye existing posts ko preserve karte hue naye SEO/agent fields add aur purane posts ke slugs backfill karta hai. `seed-blog-posts.sql` dobara chalana zaroori nahi.
2. Vercel project ke **Settings -> Environment Variables** me `SUPABASE_URL` aur `SUPABASE_ANON_KEY` add karo. Values wahi hon jo `config.js` mein hain; sirf public/anon key, `service_role` kabhi nahi. Production, Preview aur Development environments select karke redeploy karo.
3. Admin panel ke **Blog** tab mein focus keyword, apne 3–5 sachche experience notes, target reader, language aur category bharo.
4. **Generate Outline** dabao. Prompt copy hoga; **Open Gemini** dabakar prompt paste karo. JSON outline response admin mein paste karke **Import AI response** karo, outline review karke approve karo.
5. **Write Full Blog** ka prompt Gemini mein paste karo. Response ko import karke title options me se chuno aur sab SEO/content fields edit/review karo. **Fill SEO Fields**, har field ke **Regenerate**, aur **Check My Blog** bhi use kar sakte ho.
6. Har fact ko verify karke uske checkbox tick karo. Cover upload (JPG/PNG/WEBP) auto-compress hota hai; ya direct `https://` image link paste karo. Har image ka alt text aur image permission confirm karo.
7. SEO checklist complete, internal links click-check, full article review aur **Facts Checked** tick ke baad hi **Published** ya **Scheduled** save allowed hai. AI response hamesha Draft rehta hai.

AI prompt Gemini chat mein manually paste hota hai; API key website mein store nahi hoti. AI ke facts phir bhi verify karna aapki responsibility hai.

Published posts `blog.html` par list hoti hain; har post ka apna `/blog/<slug>` page, canonical/meta/social tags aur article schema hota hai. `/sitemap.xml` published indexable articles se Vercel Function ke zariye banta hai. `Hide from Google` select post ko noindex karta hai aur sitemap se hata deta hai.

### Automatic Blog Agent (Groq)

Manual AI workflow wahi rehta hai: `Generate Outline`, `Write Full Blog`, Gemini prompt copy/import aur SEO checklist unchanged hain. Automatic mode ek separate server-side Groq agent hai.

`vercel.json` mein daily cron `30 3 * * *` hai, jo **09:00 IST** (03:30 UTC) par `/api/cron/blog-agent` chalata hai. Admin panel ke **Automatic Blog Agent** card mein:

- Auto Mode on/off
- Topic list (har line par ek topic)
- Target reader
- Language
- Category
- Auto-publish on/off
- Last run time/status/message
- Protected **Run Now** button

Auto-publish off ho to generated post **Draft** save hota hai. On ho to post published save hota hai aur live blog page par dikhta hai. Agent personal experiences, fake statistics, dates, prices ya unsupported claims invent nahi karta; factual claims facts checklist mein rakhta hai.

Supabase mein [`blog.sql`](blog.sql) ka latest poora content **SQL Editor -> New query** me paste karke **Run** karo. Isse `blog_agent_settings` table, admin policies aur default topics add honge. Existing posts preserve rahenge.

Vercel project ke **Settings -> Environment Variables** mein ye server-only variables add karo:

- `GROQ_API_KEY`: Groq Console se API key.
- `GROQ_MODEL`: Groq model ID, example `llama-3.3-70b-versatile`.
- `SUPABASE_SERVICE_ROLE_KEY`: Supabase **Project Settings -> API Keys -> Secret key**. Yeh frontend/config.js mein kabhi nahi daalna.
- `CRON_SECRET`: ek long random secret; Vercel Cron request authenticate karta hai.
- `SUPABASE_URL`: Supabase project URL.

`SUPABASE_ANON_KEY` frontend/config.js ke liye required hai. Production, Preview aur Development environments select karke redeploy karo. Cron route `CRON_SECRET` se protected hai; Run Now existing Supabase admin login se protected hai.

### Google Blogger integration (optional)

Admin panel ke **Automatic Blog Agent** card mein **Publish to Google Blogger** on karein aur specific Blogspot blog ka numeric **Blogger Blog ID** daalein. Agent generated post ko Supabase aur selected Blogger blog dono me save karega. `Auto-publish generated posts` on ho to Blogger post live hoga; off ho to Blogger draft banega.

Google Blogger API ke liye Vercel server-only environment variables:

- `GOOGLE_CLIENT_ID`: Google OAuth 2.0 client ID.
- `GOOGLE_CLIENT_SECRET`: Google OAuth 2.0 client secret.
- `GOOGLE_REFRESH_TOKEN`: Blogger API scope ke saath generated refresh token.
- `BLOGGER_ACCESS_TOKEN`: optional short-lived access token; refresh-token setup recommended hai.

OAuth client ko Google Cloud Console mein Blogger API enable karke OAuth 2.0 Desktop/Web client banayein. Refresh token ko `https://www.googleapis.com/auth/blogger` scope ke saath generate karein. Blog ID Blogger API/Blogspot blog settings se numeric value ke roop mein lena hai. In values ko frontend ya GitHub me kabhi nahi daalna.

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
2. Vercel me **Add New Project** se repo import karo. Build command ki zaroorat nahi; API routes Vercel Functions ke roop me deploy hote hain.
3. Blog setup ke environment variables set karke redeploy karo.
4. Online link par `/admin.html` kholo aur login karo.

Local `python3 -m http.server` se static pages test hote hain. Server-rendered `/blog/<slug>` aur dynamic sitemap ko local test karne ke liye Vercel CLI ke `vercel dev` ki zaroorat hai.

## Dhyan rakhna

- **service_role key** kabhi website, GitHub ya kisi ko mat dena.
- Live SEO domain: `https://manpreet-portfolio-six.vercel.app/` is `index.html`, `robots.txt`, aur Vercel blog renderer me configured hai.
- Profile photo setting sirf isi browser me save hoti hai; doosre browser/device par ise phir se set karna hoga.
- Security rules `supabase.sql` me hain. Unhe mat hatana, warna data khula ho jaayega.
- Agar Supabase ya config.js sahi nahi hai, to portfolio apna purana content hi dikhata hai, kuch toot'ta nahi.
- Admin me kisi project ko delete karne par uski photo storage me bachi rehti hai (free space ke liye kabhi kabhi Storage me saaf kar sakti ho).
- Free plan ki limits badalti rehti hain, supabase.com par check kar lena.
