-- Run this in Supabase -> SQL Editor to add covers to the seven blog posts.

update public.blog_posts
set cover_url = 'https://manpreet-portfolio-six.vercel.app/studymate-ai.jpg',
    cover_alt = 'StudyMate AI interface displayed on a laptop'
where title = 'Learning by Building: From Zero Kata to StudyMate AI';

update public.blog_posts
set cover_url = 'https://manpreet-portfolio-six.vercel.app/sydney-immigration.jpg',
    cover_alt = 'Sydney Immigration India website displayed on a laptop'
where title = 'What I Learned Building a Website for Sydney Immigration India';

update public.blog_posts
set cover_url = 'https://manpreet-portfolio-six.vercel.app/social-media-cover.svg',
    cover_alt = 'Social media content planning cover for small businesses'
where title = 'A Simple Social Media Content Plan for Small Businesses';

update public.blog_posts
set cover_url = 'https://manpreet-portfolio-six.vercel.app/youtube-script-cover.svg',
    cover_alt = 'YouTube script planning cover with a video play symbol'
where title = 'Turning a Video Idea into a YouTube Script';

update public.blog_posts
set cover_url = 'https://manpreet-portfolio-six.vercel.app/ai-assistant-cover.svg',
    cover_alt = 'AI creative assistant cover with human creative work'
where title = 'Using AI as a Creative Assistant, Not a Replacement';

update public.blog_posts
set cover_url = 'https://manpreet-portfolio-six.vercel.app/youtube-seo-cover.svg',
    cover_alt = 'YouTube SEO cover with a search target symbol'
where title = 'YouTube SEO Starts Before You Upload';

update public.blog_posts
set cover_url = 'https://manpreet-portfolio-six.vercel.app/bca-marketing-cover.svg',
    cover_alt = 'BCA studies and digital marketing balance cover'
where title = 'Balancing BCA Studies with Digital Marketing';

update public.blog_posts
set cover_url = 'https://manpreet-portfolio-six.vercel.app/auto-blog-cover.svg',
    cover_alt = 'Digital marketing insights and guides cover'
where title = 'Website Analytics for Beginners: A Simple Guide';
