-- Add seven portfolio-specific posts as published content.
-- Safe to rerun: posts with the same title are skipped.

with seed(title, excerpt, content) as (
  values
    (
      'A Simple Social Media Content Plan for Small Businesses',
      'A practical way to plan useful, consistent social posts without making content feel repetitive.',
      $post$Good social media content starts with a clear purpose. Before opening a design app, decide what you want a post to do: answer a common question, introduce a service, share a useful tip, or invite people to take one simple next step.

For a small business, a basic weekly plan can be enough. Choose a few content themes that matter to your audience, then rotate between helpful information, behind-the-scenes moments, customer questions, and service details. One idea can also be adapted into several formats, such as a short video, a carousel, and a story.

Keep the message focused. A post should be easy to understand even when someone is scrolling quickly. Use a clear opening line, one main idea, and a relevant call to action. A polished design helps, but it cannot replace a useful message.

After publishing, pay attention to meaningful responses: saves, replies, questions, and conversations. Use what people respond to as inspiration for the next plan. Consistency becomes easier when content is organized around real audience needs.$post$
    ),
    (
      'Turning a Video Idea into a YouTube Script',
      'A simple scripting workflow for making videos clearer, more focused, and easier to follow.',
      $post$Every good video begins with a useful idea, but a script helps that idea reach the viewer clearly. Start by writing down the one thing someone should understand or be able to do after watching. That becomes the centre of the video.

Next, create a short outline: an opening hook, the key points, and a concise ending. The hook should tell viewers why the topic matters without promising something the video cannot deliver. Arrange the points in a natural order and remove anything that does not support the main idea.

Write the way you speak. Short sentences are easier to record and easier to follow. Read the script aloud once; if a line feels awkward, simplify it. A few notes for visuals or examples can also help the recording feel more natural.

Before publishing, choose a title that accurately describes the video and uses language your audience might search for. The goal is not to trick people into clicking. It is to help the right viewers recognize that the video is for them.$post$
    ),
    (
      'Using AI as a Creative Assistant, Not a Replacement',
      'AI tools can speed up brainstorming, but the direction and final decisions should stay human.',
      $post$AI tools can be useful when a blank page makes it hard to begin. They can suggest topic ideas, organize rough notes, or offer different ways to phrase a first draft. The best results come when the prompt includes context: who the content is for, what it should help with, and what tone feels appropriate.

An AI response is a starting point, not a finished piece. Check facts, remove generic wording, and make sure the advice fits the real audience. For brand content, add the details and perspective that only the business or creator can provide.

A practical workflow is simple: brainstorm with AI, select one strong direction, write or revise in your own voice, and review the result before publishing. Do not share private customer information in prompts, and do not rely on an answer just because it sounds confident.

Used thoughtfully, AI can make parts of the creative process quicker. Human judgment is what keeps the work accurate, relevant, and personal.$post$
    ),
    (
      'What I Learned Building a Website for Sydney Immigration India',
      'A project reflection on turning a real-world brief into a multi-page website.',
      $post$Building the Sydney Immigration India website gave me a chance to bring design and development together in a practical project. The work involved thinking about how a visitor would move through a multi-page site and how each page could make information easier to find.

One lesson I took from the project is to plan the structure before focusing on small visual details. Clear sections, readable text, and consistent navigation give a website a useful foundation. Once that foundation is in place, colours, spacing, and images can support the experience instead of distracting from it.

I also learned how valuable it is to review a page from the visitor's perspective. Is the next step obvious? Can someone scan the content quickly? Does the layout still make sense on a phone? These questions help reveal issues that are easy to miss while building.

This project was built as a multi-page React website for the Kaithal branch. It reminded me that a website is not only a collection of screens; it is a path that should help people find what they need.$post$
    ),
    (
      'Learning by Building: From Zero Kata to StudyMate AI',
      'Small projects are a practical way to learn how ideas become experiences people can use.',
      $post$Personal projects help turn abstract ideas into something you can test. While working on Zero Kata, a browser-based tic-tac-toe game, the focus is on making the basic experience clear: understand the board, make a move, and see what happens next.

StudyMate AI explores a different idea: an AI study buddy that can support learning. Projects like these encourage you to think about the person using the product, not just the tools used to create it. A helpful feature should be understandable, and an interface should make the next action easy to discover.

Building different kinds of projects also creates useful questions. What is the core purpose? What can be simplified? How will someone know the feature worked? Answering those questions is part of the design process, even for a small project.

I enjoy learning by making things, reviewing them, and improving the parts that can be clearer. Each project becomes a chance to practice problem-solving and explore a new idea.$post$
    ),
    (
      'YouTube SEO Starts Before You Upload',
      'Help the right viewers discover a video by making its topic clear from the start.',
      $post$YouTube SEO is not only about adding keywords after a video is finished. It starts with understanding what a viewer wants to learn and shaping the video around that need. A useful topic gives the script direction and helps the creator decide which examples belong in the video.

Before recording, write down a few phrases someone might use to search for the topic. Use them to understand the language around the subject, then create a title that sounds natural and accurately represents the content. The opening of the video should quickly confirm that viewers are in the right place.

Descriptions can add context, but they should be written for people first. Summarize what the video covers and include relevant details without repeating the same phrase unnaturally. A clear thumbnail and a focused script also help set the right expectation.

Search visibility can bring viewers to a video; useful content gives them a reason to keep watching. Good optimization connects a real question with an honest, well-organized answer.$post$
    ),
    (
      'Balancing BCA Studies with Digital Marketing',
      'A flexible routine for learning technical subjects and creative skills side by side.',
      $post$Studying BCA while learning digital marketing means switching between different kinds of thinking. One moment may involve a technical concept; another may involve writing a caption, planning content, or understanding an audience. A simple routine can make that variety easier to manage.

I find it helpful to choose a small priority for each study session. Instead of trying to do everything at once, set aside focused time for coursework, then a separate block for a marketing task or personal project. Keeping a short list of next steps makes it easier to restart after a busy day.

The two areas can also complement each other. Technical learning helps me understand how websites and digital tools work, while marketing encourages me to think about the people using them and the message they need.

Progress does not have to mean mastering everything immediately. Consistent practice, curiosity, and taking time to review what I have learned are valuable parts of building a path across both fields.$post$
    )
)
insert into public.blog_posts (title, excerpt, content, is_published, slug, status, published_at)
select seed.title,
       seed.excerpt,
       seed.content,
       true,
       array_to_string((
         regexp_split_to_array(
           trim(both '-' from regexp_replace(lower(seed.title), '[^a-z0-9]+', '-', 'g')),
           '-'
         )
       )[1:6], '-'),
       'published',
       now()
from seed
where not exists (
  select 1
  from public.blog_posts existing
  where existing.title = seed.title
);

-- Add topic-specific cover images to the seeded posts.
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